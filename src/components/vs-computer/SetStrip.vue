<script setup lang="ts">
import CellWithIcons from '@/components/boards/CellWithIcons.vue'
import { SET_ICONS } from './setIcons'

defineProps<{
  setIndex: number
}>()
</script>

<template>
  <div class="set-strip">
    <CellWithIcons
      v-for="(icons, i) in SET_ICONS"
      :key="icons"
      :icons="icons"
      class="set-chip"
      :class="{ current: i === setIndex, done: i < setIndex }"
    />
  </div>
</template>

<style scoped>
.set-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 4px;
}
/* !important beats the page's blue background on every th (App.vue) */
.set-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 4px;
  border: 0;
  background: transparent !important;
  color: #000;
  opacity: 0.6;
}
/* the stroke makes the thin icons bolder; it is in the icon's own units, 512 to its width */
.set-chip :deep(.icon) {
  width: 12px !important;
  height: 12px !important;
  overflow: visible;
  stroke: currentColor;
  stroke-width: 36;
}
.set-chip :deep(.icon + .icon) {
  margin-left: 1px;
}
.set-chip.done {
  opacity: 0.25;
}
.set-chip.current {
  opacity: 0.85;
}
.set-chip.current :deep(.icon) {
  width: 16px !important;
  height: 16px !important;
  stroke-width: 44;
}
</style>
