<script setup lang="ts" generic="T extends number | string">
import { computed, nextTick, ref, useId, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import PickerPanel from './PickerPanel.vue'

type Option = { value: T; label: string; disabled?: boolean }
const props = defineProps<{
  options: Option[]
  label: string
  placeholder?: string
  disabled?: boolean
  required?: boolean
  compact?: boolean
  invalid?: boolean
}>()
const model = defineModel<T>({ required: true })
const emit = defineEmits<{ change: [value: T] }>()
const open = ref(false)
const search = ref('')
const active = ref(-1)
const id = useId()
const list = ref<HTMLElement>()
const invalidChoice = ref(false)
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const selected = computed(() => props.options.find(o => o.value === model.value))
const filtered = computed(() => props.options.filter(o => normalize(o.label).includes(normalize(search.value.trim()))))
const optionId = (i: number) => id + '-' + i

function highlight(index: number) {
  active.value = index
  nextTick(() => list.value?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }))
}

watch([open, filtered], () => {
  if (!open.value) {
    search.value = ''
    return
  }
  const current = filtered.value.findIndex(o => o.value === model.value && !o.disabled)
  highlight(current < 0 ? filtered.value.findIndex(o => !o.disabled) : current)
})

function choose(o?: Option) {
  if (!o || o.disabled) return
  open.value = false
  invalidChoice.value = false
  if (model.value === o.value) return
  model.value = o.value
  emit('change', o.value)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    choose(filtered.value[active.value])
    return
  }
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(e.key)) {
    if (props.options.length <= 8 && e.key.length === 1) {
      const index = filtered.value.findIndex(o => !o.disabled && normalize(o.label).startsWith(normalize(e.key)))
      if (index >= 0) highlight(index)
    }
    return
  }
  e.preventDefault()
  const direction = ['ArrowUp', 'End'].includes(e.key) ? -1 : 1
  const count = filtered.value.length
  let next = e.key === 'Home' ? -1 : e.key === 'End' ? count : active.value
  for (let i = 0; i < count; i++) {
    next = (next + direction + count) % count
    if (!filtered.value[next]?.disabled) return highlight(next)
  }
}
</script>

<template>
  <div class="select">
    <PickerPanel v-model:open="open" :label="label" :disabled="disabled" :compact="compact" :invalid="invalid || invalidChoice">
      <template #trigger>
        <span class="value" :class="{ empty: !selected }">{{ selected?.label || placeholder || 'Seleccionar' }}</span>
        <AppIcon name="chevron-down" :size="17" />
      </template>
      <input
        v-if="options.length > 8"
        v-model="search"
        data-picker-focus
        type="search"
        autocomplete="off"
        placeholder="Buscar"
        role="combobox"
        aria-expanded="true"
        :aria-label="'Buscar en ' + label"
        :aria-controls="id"
        :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
        @keydown="onKey"
      />
      <div
        :id="id"
        ref="list"
        class="options"
        role="listbox"
        :aria-label="label"
        :tabindex="options.length <= 8 ? 0 : -1"
        :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
        @keydown="onKey"
      >
        <div
          v-for="(option, i) in filtered"
          :id="optionId(i)"
          :key="option.value"
          role="option"
          :aria-selected="model === option.value"
          :aria-current="active === i"
          :aria-disabled="option.disabled || undefined"
          @click="choose(option)"
        >
          {{ option.label }}
          <AppIcon v-if="model === option.value" name="check" :size="18" />
        </div>
        <p v-if="!filtered.length" role="status">Sin opciones disponibles</p>
      </div>
    </PickerPanel>
    <input
      v-if="required && !disabled"
      class="sr-only"
      tabindex="-1"
      aria-hidden="true"
      required
      :value="selected && model !== '' ? String(model) : ''"
      @invalid.prevent="invalidChoice = open = true"
    />
  </div>
</template>

<style scoped lang="scss">
.select { position: relative; min-width: 0; }
.value {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  &.empty { color: $ink-muted; }
}
.options {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  max-height: 60dvh;
  overflow-y: auto;
  padding: 0.25rem;
  [role='option'] {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.6rem 0.75rem;
    min-height: $tap;
    border-radius: $radius-sm;
    cursor: pointer;
    overflow-wrap: anywhere;
    &[aria-selected='true'] { font-weight: 700; background: $navy-soft; }
    &[aria-current='true'], &:hover { background: $sky-2; }
    &[aria-disabled='true'] { color: $ink-muted; cursor: not-allowed; }
  }
  p { color: $ink-muted; padding: 1rem 0; text-align: center; }
}
</style>
