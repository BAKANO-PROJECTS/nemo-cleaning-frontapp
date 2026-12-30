<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import PickerPanel from './PickerPanel.vue'

const props = withDefaults(defineProps<{
  label?: string
  from?: number
  to?: number
  step?: 1 | 5 | 10 | 15 | 30
  disabled?: boolean
}>(), { from: 6, to: 20, step: 15 })
const model = defineModel<string>({ required: true })
const open = ref(false)
const hour = ref('')
const minute = ref(0)
const pad = (value: number) => String(value).padStart(2, '0')
const hours = computed(() => Array.from({ length: props.to - props.from + 1 }, (_, i) => pad(props.from + i)))
const minutes = computed(() => {
  const step = props.step === 1 ? 5 : props.step
  return Array.from({ length: 60 / step }, (_, i) => i * step)
})
const display = computed(() => hour.value + ':' + pad(minute.value))

watch(open, (visible) => {
  if (!visible) return
  const [hh = '', mm = '00'] = model.value.split(':')
  hour.value = hours.value.includes(hh) ? hh : pad(props.from)
  minute.value = Number(mm) % props.step === 0 ? Number(mm) : 0
})

function chooseMinute(value: number) {
  minute.value = value
  if (props.step !== 1) save()
}

function save() {
  model.value = display.value
  open.value = false
}
</script>

<template>
  <PickerPanel v-model:open="open" label="Elegir hora" :trigger-label="label" :disabled="disabled">
    <template #trigger>
      <AppIcon name="clock" :size="18" />
      <span class="value">{{ model || 'Elegir hora' }}</span>
      <AppIcon name="chevron-down" :size="16" />
    </template>
    <p class="caption">Hora · {{ display }}</p>
    <div class="hours" role="group" aria-label="Hora">
      <button
        v-for="h in hours"
        :key="h"
        type="button"
        :class="{ selected: h === hour }"
        :aria-pressed="h === hour"
        @click="hour = h"
      >{{ h }}</button>
    </div>
    <p class="caption">Minutos</p>
    <div class="minutes" role="group" aria-label="Minutos">
      <button
        v-for="m in minutes"
        :key="m"
        type="button"
        :class="{ selected: m === minute }"
        :aria-pressed="m === minute"
        @click="chooseMinute(m)"
      >:{{ pad(m) }}</button>
    </div>
    <div v-if="step === 1" class="adjust">
      <button type="button" aria-label="Restar un minuto" :disabled="minute === 0" @click="minute--"><AppIcon name="minus" /></button>
      <strong>{{ display }}</strong>
      <button type="button" aria-label="Sumar un minuto" :disabled="minute === 59" @click="minute++"><AppIcon name="plus" /></button>
    </div>
    <button type="button" class="btn btn--primary confirm" @click="save">Usar {{ display }}</button>
  </PickerPanel>
</template>

<style scoped lang="scss">
.value { flex: 1; min-width: 0; }
.caption { margin: 0.6rem 0 0.35rem; font-size: $text-sm; font-weight: 700; }
.hours, .minutes, .adjust {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  button {
    min-height: $tap;
    min-width: $tap;
    border: 1.5px solid $line;
    border-radius: $radius-sm;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    &:hover { border-color: $navy; }
    &.selected { background: $navy; border-color: $navy; color: white; }
    &:disabled { opacity: 0.4; }
  }
}
.hours button { flex: 1 1 calc((100% - 1.75rem) / 6); }
.minutes button { flex: 1 1 calc((100% - 1.05rem) / 4); }
.adjust {
  justify-content: center;
  margin-top: 0.6rem;
  strong { min-width: 5rem; text-align: center; }
}
.confirm { width: 100%; margin-top: 0.75rem; }
</style>
