<script setup lang="ts">
import BaseSelect from '@/components/ui/BaseSelect.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import TimePicker from '@/components/ui/TimePicker.vue'
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseSheet from '@/components/ui/BaseSheet.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { managementService } from '@/services/management.service'
import { useToastStore } from '@/stores/toast'
import MoneyField from '@/components/admin/finance/MoneyField.vue'
import { officePlan, officeQuoteStatus, options } from '@/config/labels'
import { addDays, dateTime, errorMessage, intlPhone, money, todayISO, whatsappUrl } from '@/utils/format'
import type { OfficeQuote, OfficeQuoteStatus } from '@/types/api'

const props = defineProps<{ quote: OfficeQuote | null }>()
const emit = defineEmits<{ close: []; changed: [q: OfficeQuote] }>()
const router = useRouter()
const toast = useToastStore()
const busy = ref(false)
const converting = ref(false)
const conv = reactive({ date: addDays(todayISO(), 1), time: '09:00', address: '' })

watch(
  () => props.quote,
  () => {
    converting.value = false
    conv.address = ''
  },
)

async function setStatus(status: OfficeQuoteStatus) {
  if (!props.quote || status === props.quote.status) return
  busy.value = true
  try {
    const q = await managementService.updateOfficeQuote(props.quote._id, { status })
    emit('changed', q)
    toast.success('Estado actualizado')
  } catch (e) {
    toast.error(errorMessage(e))
  } finally {
    busy.value = false
  }
}

// Plan mensual (tarifa especial) o valor negociado: gerencia fija el monto antes de convertir.
const agreed = ref(0)
watch(
  () => props.quote,
  (q) => (agreed.value = q?.estimate ?? 0),
  { immediate: true },
)

async function saveEstimate() {
  if (!props.quote || agreed.value <= 0) return
  busy.value = true
  try {
    const q = await managementService.updateOfficeQuote(props.quote._id, { estimate: agreed.value })
    emit('changed', q)
    toast.success('Valor guardado')
  } catch (e) {
    toast.error(errorMessage(e))
  } finally {
    busy.value = false
  }
}

async function convert() {
  if (!props.quote) return
  busy.value = true
  try {
    const b = await managementService.convertOfficeQuote(props.quote._id, {
      date: conv.date,
      time: conv.time,
      address: conv.address || undefined,
    })
    toast.success(`Servicio ${b.code} agendado`)
    router.push(`/admin/pedidos/${b._id}`)
  } catch (e) {
    toast.error(errorMessage(e))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <BaseSheet :open="Boolean(quote)" :title="quote ? `Cotización ${quote.code}` : ''" side @close="emit('close')">
    <div v-if="quote" class="qs">
      <div class="qs__head">
        <StatusBadge :tone="officeQuoteStatus[quote.status].tone" :label="officeQuoteStatus[quote.status].label" />
        <span class="muted">{{ dateTime(quote.createdAt) }}</span>
      </div>

      <section class="qs__block">
        <h3>{{ quote.contact.company || quote.contact.name }}</h3>
        <p v-if="quote.contact.company">{{ quote.contact.name }}</p>
        <div class="qs__links">
          <a v-if="quote.contact.phone" :href="`tel:+${intlPhone(quote.contact.phone)}`" class="btn btn--ghost btn--sm"><AppIcon name="phone" /> Llamar</a>
          <a v-if="quote.contact.phone" :href="whatsappUrl(quote.contact.phone, `Hola ${quote.contact.name}, te escribimos de Nemo Cleaning por tu cotización ${quote.code}.`)" target="_blank" rel="noopener" class="btn btn--whatsapp btn--sm"><AppIcon name="whatsapp" /> WhatsApp</a>
          <a v-if="quote.contact.email" :href="`mailto:${quote.contact.email}`" class="btn btn--ghost btn--sm"><AppIcon name="mail" /> Correo</a>
        </div>
      </section>

      <ul class="qs__facts">
        <li><span>Área</span><strong>{{ quote.squareMeters }} m²</strong></li>
        <li><span>Plan</span><strong>{{ officePlan[quote.plan] }}</strong></li>
        <li v-if="quote.chairsFabric"><span>Sillas de tela</span><strong>{{ quote.chairsFabric }}</strong></li>
        <li v-if="quote.chairsMixed"><span>Sillas mixtas</span><strong>{{ quote.chairsMixed }}</strong></li>
        <li v-if="quote.windows"><span>Ventanales</span><strong>{{ quote.windows }}</strong></li>
        <li v-if="quote.bathrooms"><span>Baños</span><strong>{{ quote.bathrooms }}</strong></li>
      </ul>
      <p v-if="quote.notes" class="qs__notes">{{ quote.notes }}</p>

      <section class="qs__block">
        <ul class="qs__breakdown">
          <li v-for="l in quote.breakdown" :key="l.label"><span>{{ l.label }}</span><span class="money">{{ money(l.amount) }}</span></li>
        </ul>
        <p class="qs__total">
          <span>{{ quote.plan === 'mensual' ? 'Valor acordado' : 'Estimado' }}</span>
          <strong class="money">{{ quote.estimate === null ? 'Tarifa especial (por definir)' : money(quote.estimate) }}</strong>
        </p>
        <form v-if="!quote.booking" class="qs__price" @submit.prevent="saveEstimate">
          <MoneyField v-model="agreed" label="Ajustar valor acordado" />
          <button type="submit" class="btn btn--soft" :disabled="busy || agreed <= 0">Guardar valor</button>
        </form>
      </section>

      <div class="field">
        <span class="field__label">Estado</span>
        <BaseSelect
          :model-value="quote.status"
          label="Estado"
          :options="options(officeQuoteStatus)"
          :disabled="busy" @change="setStatus($event as OfficeQuoteStatus)"
        />
      </div>

      <RouterLink v-if="quote.booking" :to="`/admin/pedidos/${quote.booking}`" class="btn btn--soft btn--block">
        <AppIcon name="list" /> Ver servicio agendado
      </RouterLink>
      <template v-else>
        <p v-if="quote.estimate === null" class="muted qs__hint">Define el valor acordado para convertirla en servicio agendado.</p>
        <button v-if="!converting" type="button" class="btn btn--primary btn--block" :disabled="quote.estimate === null" @click="converting = true">
          <AppIcon name="calendar" /> Agendar servicio
        </button>
        <form v-else class="qs__conv" @submit.prevent="convert">
          <div class="form-row">
            <div class="field"><span class="field__label">Fecha</span><DatePicker v-model="conv.date" label="Fecha" /></div>
            <div class="field"><span class="field__label">Hora</span><TimePicker v-model="conv.time" label="Hora" :step="1" :from="0" :to="23" /></div>
          </div>
          <label class="field"><span class="field__label">Dirección (opcional)</span><input v-model="conv.address" type="text" /></label>
          <div class="qs__links">
            <button type="button" class="btn btn--ghost" @click="converting = false">Cancelar</button>
            <button type="submit" class="btn btn--primary" :disabled="busy">Agendar servicio</button>
          </div>
        </form>
      </template>
    </div>
  </BaseSheet>
</template>

<style scoped lang="scss">
.qs__price {
  display: flex;
  align-items: flex-end;
  gap: 0.6rem;
  margin-top: 0.75rem;

  > :first-child {
    flex: 1;
  }
}

.qs__hint {
  font-size: $text-xs;
}

.qs {
  display: flex;
  flex-direction: column;
  gap: 1rem;

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: $text-xs;
  }

  &__block h3 {
    font-size: $text-lg;
  }

  &__links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.6rem;
    justify-content: flex-end;

    .btn {
      min-height: $tap;
    }
  }

  &__block &__links {
    justify-content: flex-start;
  }

  &__facts {
    list-style: none;
    @include flex-cards(90px, 0.5rem);

    li {
      background: $sky;
      border-radius: $radius-sm;
      padding: 0.6rem 0.75rem;
      display: flex;
      flex-direction: column;
      font-size: $text-xs;
      color: $ink-muted;

      strong {
        color: $ink;
        font-size: $text-base;
      }
    }
  }

  &__notes {
    font-size: $text-sm;
    background: $warning-bg;
    padding: 0.75rem;
    border-radius: $radius-sm;
  }

  &__breakdown {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    font-size: $text-sm;

    li {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
    }
  }

  &__total {
    display: flex;
    justify-content: space-between;
    margin-top: 0.6rem;
    padding-top: 0.6rem;
    border-top: 1px dashed $line-strong;
    font-weight: 800;

    strong {
      font-size: $text-lg;
      color: $navy;
    }
  }

  &__conv {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.9rem;
    border-radius: $radius-md;
    background: $sky;
  }
}
</style>
