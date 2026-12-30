<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import MonthPicker from '@/components/ui/MonthPicker.vue'

/** Selector de mes con flechas (como cambiar de hoja en el Excel). v-model "YYYY-MM". */
const model = defineModel<string>({ required: true })
defineProps<{ label?: string }>()

function shift(n: number) {
  const [y = 2026, m = 1] = model.value.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  model.value = d.toISOString().slice(0, 7)
}
</script>

<template>
  <div class="mnav">
    <span class="field__label">{{ label || 'Mes' }}</span>
    <div class="mnav__row">
      <button type="button" class="btn btn--ghost btn--icon" aria-label="Mes anterior" @click="shift(-1)">
        <AppIcon name="chevron-left" />
      </button>
      <div class="mnav__pick">
        <MonthPicker v-model="model" />
      </div>
      <button type="button" class="btn btn--ghost btn--icon" aria-label="Mes siguiente" @click="shift(1)">
        <AppIcon name="chevron-right" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mnav {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;

  &__row {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  &__pick {
    flex: 1;
    min-width: 0;
  }
}
</style>
