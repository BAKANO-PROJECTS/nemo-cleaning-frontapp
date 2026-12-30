<script setup lang="ts">
import BaseSelect from '@/components/ui/BaseSelect.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { bookingStatus, options, paymentStatus } from '@/config/labels'
import type { BookingFilters } from '@/services/bookings.service'

const filters = defineModel<BookingFilters>({ required: true })
const open = ref(false)
const statuses = [{ value: '' as const, label: 'Todos' }, ...options(bookingStatus)]
const payments = [{ value: '' as const, label: 'Todos' }, ...options(paymentStatus)]

function clear() {
  Object.assign(filters.value, { status: '', paymentStatus: '', from: '', to: '', q: '' })
}
</script>

<template>
  <div class="filters">
    <div class="filters__row">
      <label class="filters__search">
        <AppIcon name="search" :size="18" />
        <span class="sr-only">Buscar</span>
        <input v-model="filters.q" type="search" placeholder="Código, cliente, teléfono…" />
      </label>
      <button type="button" class="btn btn--ghost btn--icon filters__toggle" :aria-expanded="open" aria-label="Más filtros" @click="open = !open">
        <AppIcon name="filter" />
      </button>
    </div>
    <div class="filters__more" :class="{ 'is-open': open }">
      <div class="field">
        <span class="field__label">Estado</span>
        <BaseSelect :model-value="filters.status ?? ''" label="Estado" :options="statuses" @change="filters.status = $event" />
      </div>
      <div class="field">
        <span class="field__label">Pago</span>
        <BaseSelect :model-value="filters.paymentStatus ?? ''" label="Pago" :options="payments" @change="filters.paymentStatus = $event" />
      </div>
      <div class="field">
        <span class="field__label">Desde</span>
        <DatePicker v-model="filters.from" label="Desde" clearable :max="filters.to" />
      </div>
      <div class="field">
        <span class="field__label">Hasta</span>
        <DatePicker v-model="filters.to" label="Hasta" clearable :min="filters.from" />
      </div>
      <button type="button" class="btn btn--soft btn--sm filters__clear" @click="clear">Limpiar</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.filters {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  &__row {
    display: flex;
    gap: 0.5rem;
  }

  &__search {
    flex: 1;
    position: relative;
    display: block;

    svg {
      position: absolute;
      left: 0.85rem;
      top: 50%;
      transform: translateY(-50%);
      color: $ink-muted;
    }

    input {
      padding-left: 2.5rem;
    }
  }

  &__toggle {
    @include from('lg') {
      display: none;
    }
  }

  &__more {
    display: none;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: flex-end;

    &.is-open {
      display: flex;
    }

    @include from('lg') {
      display: flex;
    }

    .field {
      flex: 1 1 150px;
    }
  }

  &__clear {
    min-height: $tap;
  }
}
</style>
