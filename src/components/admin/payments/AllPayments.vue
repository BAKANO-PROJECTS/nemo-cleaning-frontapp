<script setup lang="ts">
import BaseSelect from '@/components/ui/BaseSelect.vue'
import DatePicker from '@/components/ui/DatePicker.vue'
import { onMounted, toRef } from 'vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import Pagination from '@/components/admin/common/Pagination.vue'
import FilterBar from '@/components/admin/finance/FilterBar.vue'
import ProofLink from './ProofLink.vue'
import { usePagedList } from '@/composables/admin/usePagedList'
import { bookingsService, type PaymentFilters } from '@/services/bookings.service'
import { useAdminScope } from '@/stores/adminScope'
import { moneyMethods, options, paymentMethod, paymentRecordStatus } from '@/config/labels'
import { dateTime, money } from '@/utils/format'

const scope = useAdminScope()
const branch = toRef(scope, 'branch')
const initial: PaymentFilters = { status: '', method: '', from: '', to: '' }
const statuses = [{ value: '' as const, label: 'Todos' }, ...options(paymentRecordStatus)]
const methods = [{ value: '' as const, label: 'Todos' }, ...moneyMethods]
const { filters, items, page, pages, total, loading, load } = usePagedList(
  (q) => bookingsService.payments({ ...q, branch: scope.query }),
  initial,
  [branch],
)
onMounted(() => load(1))
</script>

<template>
  <div>
    <FilterBar>
      <div class="field">
        <span class="field__label">Estado</span>
        <BaseSelect
          :model-value="filters.status ?? ''"
          label="Estado"
          :options="statuses"
          @change="filters.status = $event"
        />
      </div>
      <div class="field">
        <span class="field__label">Método</span>
        <BaseSelect :model-value="filters.method ?? ''" label="Método" :options="methods" @change="filters.method = $event" />
      </div>
      <div class="field"><span class="field__label">Desde</span><DatePicker v-model="filters.from" label="Desde" clearable :max="filters.to" /></div>
      <div class="field"><span class="field__label">Hasta</span><DatePicker v-model="filters.to" label="Hasta" clearable :min="filters.from" /></div>
    </FilterBar>

    <div v-if="loading && !items.length" class="rows">
      <span v-for="i in 5" :key="i" class="skeleton" style="height: 64px"></span>
    </div>
    <p v-else-if="!items.length" class="empty">No hay pagos con esos filtros.</p>
    <ul v-else class="rows">
      <li v-for="p in items" :key="p._id" class="row">
        <ProofLink v-if="p.proofUrl" :url="p.proofUrl" class="row__proof" />
        <div class="row__main">
          <RouterLink :to="`/admin/pedidos/${p.booking}`" class="row__code">{{ p.bookingCode }}</RouterLink>
          <span class="row__meta">
            {{ paymentMethod[p.method] }}{{ p.provider === 'payphone' ? ' · Payphone' : '' }} · {{ dateTime(p.createdAt) }}
            <template v-if="p.registeredBy?.name"> · {{ p.registeredBy.name }}</template>
          </span>
          <span v-if="p.note" class="row__meta">{{ p.note }}</span>
        </div>
        <div class="row__end">
          <strong class="money">{{ money(p.amount) }}</strong>
          <StatusBadge :tone="paymentRecordStatus[p.status].tone" :label="paymentRecordStatus[p.status].label" />
        </div>
      </li>
    </ul>
    <Pagination :page="page" :pages="pages" :total="total" @go="load" />
  </div>
</template>

<style scoped lang="scss">
.rows {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.row {
  @include card(0.75rem 0.9rem);
  display: flex;
  align-items: center;
  gap: 0.75rem;

  &__proof {
    width: 48px !important;
    height: 48px !important;
  }

  &__main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  &__code {
    font-weight: 800;
    color: $navy;
  }

  &__meta {
    font-size: $text-xs;
    color: $ink-muted;
  }

  &__end {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.25rem;
  }
}
</style>
