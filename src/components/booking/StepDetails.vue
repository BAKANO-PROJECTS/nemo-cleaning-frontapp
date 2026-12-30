<script setup lang="ts">
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { computed, ref, watch } from 'vue'
import LocationPicker from './LocationPicker.vue'
import { draft } from '@/composables/booking/useBookingDraft'
import { useCatalogStore } from '@/stores/catalog'
import { useCustomerStore } from '@/stores/customer'

const customer = useCustomerStore()
const catalog = useCatalogStore()
// Urbanizaciones de la sucursal elegida; "Otra" deja escribirla.
const zones = computed(() => catalog.branchById(draft.branch)?.zones || [])
// En Vía a la Costa muchas casas no tienen dirección clara: ahí el GPS se destaca.
// Al pedir factura se propone el celular ya escrito (casi siempre es el mismo); se puede cambiar.
watch(
  () => draft.invoice.required,
  (on) => {
    if (on && !draft.invoice.phone) draft.invoice.phone = draft.customer.phone
  },
)
const gpsRecommended = computed(() => catalog.branchById(draft.branch)?.slug === 'via-a-la-costa')
const other = ref(!!draft.zone && !zones.value.includes(draft.zone))
const zoneSelect = computed({
  get: () => (other.value ? '__other' : draft.zone),
  set: (v: string) => {
    other.value = v === '__other'
    draft.zone = other.value ? '' : v
  },
})
</script>

<template>
  <div class="details">
    <fieldset class="details__group">
      <legend>Dirección del servicio</legend>
      <div v-if="zones.length" class="field">
        <span class="field__label">Urbanización / zona *</span>
        <BaseSelect
          v-model="zoneSelect"
          label="Urbanización / zona"
          :options="[...zones.map(z => ({ value: z, label: z })), { value: '__other', label: 'Otra' }]"
          placeholder="Elige tu urbanización" required
        />
      </div>
      <label v-if="zones.length && other" class="field">
        <span class="field__label">¿Cuál urbanización? *</span>
        <input v-model="draft.zone" type="text" placeholder="Nombre de tu urbanización" required />
      </label>
      <label class="field">
        <span class="field__label">Dirección *</span>
        <input
          v-model="draft.address"
          type="text"
          autocomplete="street-address"
          placeholder="Urbanización, manzana, villa / calle y número"
          required
        />
      </label>
      <label class="field">
        <span class="field__label">Referencia</span>
        <input
          v-model="draft.reference"
          type="text"
          placeholder="Junto al parque, casa esquinera blanca…"
        />
      </label>
      <LocationPicker v-model="draft.location" :recommended="gpsRecommended" />
      <label class="field">
        <span class="field__label">Notas para el equipo</span>
        <textarea
          v-model="draft.notes"
          rows="3"
          placeholder="Manchas difíciles, mascotas, acceso a garita…"
        ></textarea>
      </label>
    </fieldset>

    <fieldset class="details__group">
      <legend>Tus datos</legend>
      <label class="field">
        <span class="field__label">Nombre completo *</span>
        <input v-model="draft.customer.name" type="text" autocomplete="name" required />
      </label>
      <div class="form-row">
        <label class="field">
          <span class="field__label">Celular (WhatsApp) *</span>
          <input
            v-model="draft.customer.phone"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            placeholder="0991234567"
            required
          />
        </label>
        <label class="field">
          <span class="field__label">Correo *</span>
          <input
            v-model="draft.customer.email"
            type="email"
            inputmode="email"
            autocomplete="email"
            placeholder="tu@correo.com"
            :readonly="customer.isAuthenticated"
            required
          />
          <span v-if="customer.isAuthenticated" class="field__hint">
            Ingresaste con este correo: la reserva quedará en Mi cuenta.
          </span>
        </label>
      </div>
      <label class="field">
        <span class="field__label">Cédula (opcional)</span>
        <input v-model="draft.customer.documentId" type="text" inputmode="numeric" maxlength="13" />
      </label>
    </fieldset>

    <label class="check details__toggle">
      <input v-model="draft.invoice.required" type="checkbox" />
      Necesito factura con otros datos
    </label>

    <Transition name="fade">
      <fieldset v-if="draft.invoice.required" class="details__group details__group--soft">
        <legend>Datos de facturación</legend>
        <div class="form-row">
          <label class="field">
            <span class="field__label">Razón social / Nombre *</span>
            <input v-model="draft.invoice.name" type="text" />
          </label>
          <label class="field">
            <span class="field__label">RUC o cédula *</span>
            <input
              v-model="draft.invoice.documentId"
              type="text"
              inputmode="numeric"
              maxlength="13"
            />
          </label>
        </div>
        <div class="form-row">
          <label class="field">
            <span class="field__label">Correo para la factura *</span>
            <input v-model="draft.invoice.email" type="email" inputmode="email" autocomplete="email" />
          </label>
          <label class="field">
            <span class="field__label">Teléfono *</span>
            <input
              v-model="draft.invoice.phone"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              placeholder="0991234567"
            />
          </label>
        </div>
        <label class="field">
          <span class="field__label">Dirección</span>
          <input v-model="draft.invoice.address" type="text" />
        </label>
      </fieldset>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
.details {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;

  &__group {
    border: none;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;

    legend {
      font-weight: 800;
      font-size: $text-base;
      color: $navy;
      margin-bottom: 0.75rem;
    }

    &--soft {
      padding: 1rem;
      border-radius: $radius-md;
      background: $sky;
    }
  }

  input[readonly] {
    background: $sky;
    color: $ink-soft;
  }

  &__toggle {
    padding: 0.25rem 0;
  }
}
</style>
