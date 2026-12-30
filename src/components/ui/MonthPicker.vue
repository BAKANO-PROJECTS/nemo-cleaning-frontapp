<script setup lang="ts">
import { ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import PickerPanel from './PickerPanel.vue'
import { monthISO, monthLabel } from '@/utils/format'

const model = defineModel<string>({ required: true })
const open = ref(false)
const year = ref(0)
const format = new Intl.DateTimeFormat('es-EC', { month: 'long', timeZone: 'UTC' })
const months = Array.from({ length: 12 }, (_, i) => ({
  number: String(i + 1).padStart(2, '0'),
  label: format.format(new Date(Date.UTC(2026, i, 1))),
}))
watch(open, (visible) => {
  if (visible) year.value = Number((model.value || monthISO()).slice(0, 4))
})

function pick(number: string) {
  model.value = year.value + '-' + number
  open.value = false
}
</script>

<template>
  <PickerPanel v-model:open="open" label="Elegir mes">
    <template #trigger>
      <span class="month">{{ monthLabel(model) }}</span>
      <AppIcon name="chevron-down" :size="16" />
    </template>
    <div class="year">
      <button type="button" aria-label="Año anterior" @click="year--"><AppIcon name="chevron-left" /></button>
      <strong aria-live="polite">{{ year }}</strong>
      <button type="button" aria-label="Año siguiente" @click="year++"><AppIcon name="chevron-right" /></button>
    </div>
    <div class="months" role="group" :aria-label="'Meses de ' + year">
      <button
        v-for="m in months"
        :key="m.number"
        type="button"
        :aria-pressed="model === year + '-' + m.number"
        @click="pick(m.number)"
      >{{ m.label }}</button>
    </div>
  </PickerPanel>
</template>

<style scoped lang="scss">
.month { flex: 1; min-width: 0; text-transform: capitalize; line-height: 1.3; }
.year, .months {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  button {
    min-width: $tap;
    min-height: $tap;
    border-radius: $radius-sm;
    &:hover { background: $navy-soft; }
    &[aria-pressed='true'] { color: white; background: $navy; }
  }
}
.months button {
  flex: 1 1 calc((100% - 1rem) / 3);
  font-weight: 600;
  text-transform: capitalize;
  font-size: $text-sm;
}
</style>
