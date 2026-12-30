<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  label: string
  triggerLabel?: string
  disabled?: boolean
  compact?: boolean
  invalid?: boolean
}>()
const open = defineModel<boolean>('open', { required: true })
const trigger = ref<HTMLButtonElement>()
const panel = ref<HTMLElement>()
const desktop = window.matchMedia('(min-width: 768px)')
let previousOverflow = ''

function position() {
  if (!trigger.value || !panel.value) return
  const box = panel.value
  if (!desktop.matches) {
    box.removeAttribute('style')
    return
  }
  const rect = trigger.value.getBoundingClientRect()
  const width = Math.min(window.innerWidth - 24, Math.max(340, rect.width))
  box.style.width = width + 'px'
  box.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)) + 'px'
  const below = window.innerHeight - rect.bottom - 16
  const above = rect.top - 16
  const available = Math.max(above, below)
  if (available < 200) {
    box.style.maxHeight = 'calc(100dvh - 24px)'
    box.style.top = '12px'
    return
  }
  const upward = below < box.scrollHeight && above > below
  box.style.maxHeight = (upward ? above : below) + 'px'
  box.style.top = (upward ? Math.max(8, rect.top - box.offsetHeight - 6) : rect.bottom + 6) + 'px'
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopImmediatePropagation()
    open.value = false
  }
  if (event.key !== 'Tab' || !panel.value) return
  const controls = panel.value.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input:not(:disabled), [tabindex="0"]')
  const first = controls[0]
  const last = controls[controls.length - 1]
  if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.value)) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

function teardown() {
  window.removeEventListener('keydown', onKey, true)
  window.removeEventListener('resize', position)
  document.body.style.overflow = previousOverflow
}

watch(open, async (visible) => {
  if (!visible) {
    teardown()
    trigger.value?.focus({ preventScroll: true })
    return
  }
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKey, true)
  window.addEventListener('resize', position)
  await nextTick()
  position()
  const focus = panel.value?.querySelector<HTMLElement>('[data-picker-focus]')
    || panel.value?.querySelector<HTMLElement>('[aria-pressed="true"], [tabindex="0"]')
  ;(focus || panel.value)?.focus({ preventScroll: true })
})
watch(() => props.disabled, (disabled) => { if (disabled) open.value = false })
onBeforeUnmount(() => { if (open.value) teardown() })
</script>

<template>
  <button
    ref="trigger"
    class="picker-trigger"
    :class="{ compact, 'is-open': open }"
    type="button"
    :disabled="disabled"
    :aria-label="triggerLabel || label"
    :aria-expanded="open"
    :aria-invalid="invalid || undefined"
    aria-haspopup="dialog"
    @click="open = !open"
    @keydown.down.prevent="open = true"
    @keydown.up.prevent="open = true"
  >
    <slot name="trigger" />
  </button>
  <Teleport to="body">
    <Transition name="picker">
      <div v-if="open" class="picker-overlay" @pointerdown.self.prevent="open = false">
        <section ref="panel" class="picker-panel" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1">
          <header>
            <strong>{{ label }}</strong>
            <button type="button" aria-label="Cerrar selector" @click="open = false"><AppIcon name="x" /></button>
          </header>
          <slot />
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.picker-trigger {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  min-width: 0;
  min-height: $tap;
  padding: 0.65rem 0.85rem;
  border: 1.5px solid $line-strong;
  border-radius: $radius-sm;
  background: $surface;
  color: $navy;
  font-size: 16px;
  font-weight: 600;
  text-align: left;

  &.compact { padding: 0.4rem 0.6rem; font-size: $text-sm; }
  &:hover, &.is-open { border-color: $navy; }
  &[aria-invalid='true'] { border-color: $danger; }
  &:disabled { opacity: 0.6; }
}

.picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 160;
  display: flex;
  align-items: flex-end;
  background: $overlay;
  @include from('md') { background: transparent; }
}

.picker-panel {
  width: 100%;
  max-height: 92dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0.75rem 1rem calc(1rem + env(safe-area-inset-bottom));
  background: $surface;
  border-radius: $radius-lg $radius-lg 0 0;
  box-shadow: $shadow-lg;
  color: $navy;
  outline: none;

  @include from('md') {
    position: fixed;
    padding: 0.6rem 0.85rem 0.85rem;
    border: 1px solid $line;
    border-radius: $radius-md;
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.4rem;
  }
  header button {
    width: $tap;
    height: $tap;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .picker-enter-active, .picker-leave-active {
    transition: opacity 180ms ease;
    .picker-panel { transition: transform 180ms $ease-out; }
  }
  .picker-enter-from, .picker-leave-to {
    opacity: 0;
    .picker-panel {
      transform: translateY(100%);
      @include from('md') { transform: translateY(5px); }
    }
  }
}
</style>
