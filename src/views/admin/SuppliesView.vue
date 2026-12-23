<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseSheet from '@/components/ui/BaseSheet.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import ChoiceChips from '@/components/admin/operation/ChoiceChips.vue'
import MonthNav from '@/components/admin/sheet/MonthNav.vue'
import EmptyState from '@/components/admin/sheet/EmptyState.vue'
import ConfirmSheet from '@/components/admin/sheet/ConfirmSheet.vue'
import { useReport } from '@/composables/admin/useReport'
import { suppliesService, type Dispatch } from '@/services/supplies.service'
import { useAdminScope } from '@/stores/adminScope'
import { useToastStore } from '@/stores/toast'
import { errorMessage, monthISO, shortDate, todayISO } from '@/utils/format'

const scope = useAdminScope()
const toast = useToastStore()
const month = ref(monthISO())
const { data, loading, error, load } = useReport(
  () => suppliesService.report(month.value, scope.query),
  [month, toRef(scope, 'branch')],
)
const branches = computed(() => scope.visibleBranches.filter(b => b.active).map(b => ({ value: b._id, label: b.name })))
const blank = () => ({
  date: todayISO(), branch: scope.branch || branches.value[0]?.value || '',
  item: '', quantity: '', unit: '', recipient: '', note: '',
})
const form = ref(blank())
const open = ref(false)
const saving = ref(false)
const invalid = ref('')
const pending = ref<Dispatch | null>(null)
const query = ref('')
const filtered = computed(() => {
  const term = query.value.trim().toLowerCase()
  return data.value?.items.filter(row => [row.item, row.recipient, row.by].some(v => v.toLowerCase().includes(term))) ?? []
})

function start() {
  form.value = blank()
  invalid.value = ''
  open.value = true
}

async function save() {
  if (saving.value) return
  const f = form.value
  const quantity = Number(f.quantity.replace(',', '.'))
  if (!f.branch || !f.recipient.trim() || !f.item.trim() || !f.unit.trim()) {
    invalid.value = 'Completa la sucursal, el insumo, la unidad y la persona que recibe.'
    return
  }
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1000000 || Number(quantity.toFixed(3)) !== quantity) {
    invalid.value = 'Usa una cantidad mayor a cero y hasta tres decimales.'
    return
  }
  saving.value = true
  invalid.value = ''
  try {
    await suppliesService.dispatch({ ...f, quantity })
    open.value = false
    toast.success('Entrega registrada')
    query.value = ''
    if (scope.branch && scope.branch !== f.branch) scope.setBranch(f.branch)
    if (month.value !== f.date.slice(0, 7)) month.value = f.date.slice(0, 7)
    else await load()
  } catch (e) {
    invalid.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

async function voidDispatch() {
  if (!pending.value || saving.value) return
  saving.value = true
  try {
    await suppliesService.void(pending.value._id)
    pending.value = null
    toast.success('Despacho anulado')
    await load()
  } catch (e) {
    toast.error(errorMessage(e))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="supplies">
    <div class="actions">
      <MonthNav v-model="month" label="Mes del reporte" />
      <button class="btn btn--primary" type="button" :disabled="saving || !branches.length" @click="start">
        <AppIcon name="plus" /> Nuevo despacho
      </button>
    </div>
    <div v-if="loading" class="stack" aria-busy="true">
      <span v-for="n in 3" :key="n" class="skeleton" style="height: 90px"></span>
    </div>
    <div v-else-if="error" role="alert">
      {{ error }} <button class="btn btn--ghost" type="button" @click="load">Reintentar</button>
    </div>
    <EmptyState v-else-if="!data?.items.length" title="Sin despachos este mes" text="Elige otro mes o registra la primera entrega." />
    <template v-else>
      <section class="summary">
        <h3>Insumos entregados en el mes</h3>
        <p v-if="!data.totals.length">Todos los despachos del mes están anulados.</p>
        <p v-for="row in data.totals" :key="JSON.stringify([row.item, row.unit])" class="line">
          {{ row.item }} <strong>{{ row.quantity }} {{ row.unit }}</strong>
        </p>
      </section>
      <label class="field">
        <span class="field__label">Buscar en el historial</span>
        <input v-model="query" type="search" placeholder="Insumo, destinatario o responsable" />
      </label>
      <p v-if="!filtered.length" role="status">Sin coincidencias.</p>
      <ul v-else class="stack">
        <li v-for="row in filtered" :key="row._id" class="entry">
          <div>
            <strong>{{ row.item }} · {{ row.quantity }} {{ row.unit }}</strong>
            <p>{{ shortDate(row.date) }} · {{ scope.branchName(row.branch) }}</p>
            <p>{{ row.by }} entregó a {{ row.recipient }}</p>
            <small v-if="row.note">{{ row.note }}</small>
          </div>
          <strong v-if="row.voided" class="muted">Anulado</strong>
          <button v-else-if="row.canVoid" class="btn btn--ghost" type="button" :aria-label="'Anular despacho de ' + row.item" @click="pending = row">Anular</button>
        </li>
      </ul>
    </template>
    <BaseSheet :open="open" title="Nuevo despacho" :dirty="!!form.item && !saving" @close="!saving && (open = false)">
      <form id="supply-form" class="stack" @submit.prevent="save">
        <div class="field">
          <span class="field__label">Sucursal</span>
          <ChoiceChips label="Sucursal" :model-value="form.branch" :options="branches" @update:model-value="form.branch = String($event)" />
        </div>
        <div class="field">
          <span class="field__label">Fecha de entrega</span>
          <DatePicker v-model="form.date" label="Fecha de entrega" :max="todayISO()" />
        </div>
        <label class="field"><span class="field__label">Insumo</span>
          <input v-model="form.item" maxlength="100" placeholder="Ej. Desengrasante" required />
        </label>
        <div class="form-row">
          <label class="field"><span class="field__label">Cantidad</span>
            <input v-model="form.quantity" inputmode="decimal" placeholder="0,00" required />
          </label>
          <label class="field"><span class="field__label">Unidad</span>
            <input v-model="form.unit" maxlength="20" placeholder="Ej. litros" required />
          </label>
        </div>
        <label class="field"><span class="field__label">Quién recibe</span><input v-model="form.recipient" maxlength="100" required /></label>
        <label class="field"><span class="field__label">Nota opcional</span><input v-model="form.note" maxlength="300" /></label>
        <p class="muted">Administración registra el costo de compra en Gastos. La entrega solo registra cantidades.</p>
        <p v-if="invalid" role="alert">{{ invalid }}</p>
      </form>
      <template #footer>
        <button class="btn btn--primary" form="supply-form" type="submit" :disabled="saving">{{ saving ? 'Guardando…' : 'Guardar entrega' }}</button>
      </template>
    </BaseSheet>
    <ConfirmSheet :open="!!pending" title="Anular despacho" :message="`El reporte descontará ${pending?.quantity} ${pending?.unit} de ${pending?.item}. El registro quedará en el historial.`"
      confirm-label="Anular" danger :busy="saving" @close="pending = null" @confirm="voidDispatch" />
  </section>
</template>

<style scoped lang="scss">
.supplies, .stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow-wrap: anywhere;
}
.actions, .entry, .line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.actions { align-items: flex-end; }
.summary, .entry {
  @include card(1rem);
  font-size: $text-sm;
}
.summary { border-left: 4px solid $orange; }
.line {
  padding-top: 0.6rem;
  margin-top: 0.6rem;
  border-top: 1px solid $line;
  font-variant-numeric: tabular-nums;
}
.entry p { margin-top: 0.25rem; color: $ink-soft; }
[role='alert'] { color: $danger; }
</style>
