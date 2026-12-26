<script setup lang="ts">
import SuitText from './SuitText.vue'

defineProps<{
  /** Nothing is shown without a text. */
  text: string
}>()
</script>

<template>
  <div class="instructions">
    <div v-if="text" class="buy-bar">
      <b><SuitText :text="text" /></b>
      <div class="bar-buttons">
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.instructions {
  margin-top: 6px;
}
.buy-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  background: #fff8e6;
  border: 2px solid #f0ad4e;
  border-radius: 8px;
  padding: 6px 10px;
}
.bar-buttons {
  display: flex;
  flex-shrink: 0;
  margin-left: auto;
}
</style>
