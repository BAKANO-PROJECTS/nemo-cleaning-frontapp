<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import PickerPanel from './PickerPanel.vue'
import { addDays, longDate, monthLabel, monthRange, todayISO, weekStart } from '@/utils/format'

const props = defineProps<{
  label?: string
  min?: string
  max?: string
  clearable?: boolean
  placeholder?: string
  disabled?: boolean
  displayText?: string
}>()
const model = defineModel<string>({ default: '' })
const open = ref(false)
const calendar = ref<HTMLElement>()
const today = ref(todayISO())
const cursor = ref(today.value)
const month = computed(() => cursor.value.slice(0, 7))
const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const short = new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const display = computed(() => {
  if (props.displayText) return props.displayText
  if (!model.value) return props.placeholder || 'Elegir fecha'
  return short.format(new Date(model.value + 'T12:00:00Z')).replace(/\./g, '')
})

function allowed(date: string) {
  return (!props.min || date >= props.min) && (!props.max || date <= props.max)
}

function limit(date: string) {
  if (props.min && date < props.min) return props.min
  if (props.max && date > props.max) return props.max
  return date
}

watch(open, (visible) => {
  if (!visible) return
  today.value = todayISO()
  cursor.value = limit(model.value || today.value)
})

const cells = computed(() => {
  const first = weekStart(month.value + '-01')
  return Array.from({ length: 42 }, (_, i) => addDays(first, i))
})

function shiftedMonth(delta: number) {
  const [year = 2026, m = 1] = month.value.split('-').map(Number)
  return new Date(Date.UTC(year, m - 1 + delta, 1)).toISOString().slice(0, 7)
}

function canShift(delta: number) {
  const target = shiftedMonth(delta)
  return (!props.min || target >= props.min.slice(0, 7)) && (!props.max || target <= props.max.slice(0, 7))
}

function shift(delta: number) {
  if (!canShift(delta)) return
  const target = shiftedMonth(delta)
  const day = Math.min(Number(cursor.value.slice(8)), Number(monthRange(target).to.slice(8)))
  cursor.value = limit(target + '-' + String(day).padStart(2, '0'))
}

async function navigate(event: KeyboardEvent) {
  const distances: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
  const offset = distances[event.key]
  if (offset !== undefined) cursor.value = limit(addDays(cursor.value, offset))
  else if (event.key === 'Home') cursor.value = limit(weekStart(cursor.value))
  else if (event.key === 'End') cursor.value = limit(addDays(weekStart(cursor.value), 6))
  else if (event.key === 'PageUp' || event.key === 'PageDown') {
    shift((event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1))
  } else return
  event.preventDefault()
  await nextTick()
  calendar.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
}

function pick(date: string) {
  if (date && !allowed(date)) return
  model.value = date
  open.value = false
}
</script>

<template>
  <PickerPanel v-model:open="open" label="Calendario" :trigger-label="label || 'Elegir fecha'" :disabled="disabled">
    <template #trigger>
      <AppIcon name="calendar" :size="18" />
      <span class="value" :class="{ empty: !model }">{{ display }}</span>
      <AppIcon name="chevron-down" :size="16" />
    </template>
    <div class="navigation">
      <button type="button" aria-label="Año anterior" :disabled="!canShift(-12)" @click="shift(-12)">
        <AppIcon name="chevron-left" :size="16" /><AppIcon name="chevron-left" :size="16" />
      </button>
      <button type="button" aria-label="Mes anterior" :disabled="!canShift(-1)" @click="shift(-1)">
        <AppIcon name="chevron-left" :size="20" />
      </button>
      <strong aria-live="polite">{{ monthLabel(month) }}</strong>
      <button type="button" aria-label="Mes siguiente" :disabled="!canShift(1)" @click="shift(1)">
        <AppIcon name="chevron-right" :size="20" />
      </button>
      <button type="button" aria-label="Año siguiente" :disabled="!canShift(12)" @click="shift(12)">
        <AppIcon name="chevron-right" :size="16" /><AppIcon name="chevron-right" :size="16" />
      </button>
    </div>
    <div ref="calendar" class="calendar" role="group" :aria-label="monthLabel(month)" @keydown="navigate">
      <span v-for="day in weekdays" :key="day" aria-hidden="true">{{ day }}</span>
      <button
        v-for="date in cells"
        :key="date"
        type="button"
        :class="{ outside: date.slice(0, 7) !== month, today: date === today, selected: date === model }"
        :aria-pressed="date === model"
        :aria-label="longDate(date)"
        :disabled="!allowed(date)"
        :tabindex="date === cursor ? 0 : -1"
        :data-picker-focus="date === cursor ? '' : undefined"
        @click="pick(date)"
      >{{ Number(date.slice(8)) }}</button>
    </div>
    <div class="actions">
      <button v-if="clearable && model" type="button" @click="pick('')">Sin fecha</button>
      <button v-if="allowed(today)" type="button" @click="pick(today)">Hoy</button>
    </div>
  </PickerPanel>
</template>

<style scoped lang="scss">
.value {
  flex: 1;
  min-width: 0;
  line-height: 1.3;
  &.empty { color: $ink-muted; font-weight: 500; }
  &::first-letter { text-transform: uppercase; }
}

.navigation, .actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  button {
    min-height: $tap;
    min-width: $tap;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: $radius-sm;
  }
  strong {
    flex: 1;
    text-align: center;
    text-transform: capitalize;
    font-size: $text-sm;
  }
}

.calendar {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -0.25rem;
  > * {
    width: calc(100% / 7);
    text-align: center;
    font-size: $text-sm;
    font-weight: 600;
  }
  span { color: $ink-muted; padding: 0.4rem 0; }
  button {
    min-height: $tap;
    font-variant-numeric: tabular-nums;
    border-radius: $radius-md;
  }
  .outside { color: $ink-muted; font-weight: 400; }
  .today { box-shadow: inset 0 0 0 2px $orange; }
  .selected { background: $navy; color: white; }
}

.actions {
  justify-content: flex-end;
  gap: 0.5rem;
  button { padding: 0 0.7rem; font-size: $text-sm; font-weight: 700; }
}

button:hover:not(:disabled, .selected) { background: $navy-soft; }
button:disabled { opacity: 0.35; cursor: not-allowed; }
</style>
