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
  padding: 2px 3px;
  border: 0;
  border-radius: 6px;
  background: transparent !important;
  color: #444;
}
.set-chip :deep(.icon) {
  width: 11px !important;
  height: 11px !important;
}
.set-chip.done {
  opacity: 0.35;
}
.set-chip.current {
  background: #fff3cd !important;
  border: 2px solid #f0ad4e;
  padding: 2px 5px;
  color: #000;
}
.set-chip.current :deep(.icon) {
  width: 20px !important;
  height: 20px !important;
}
</style>
