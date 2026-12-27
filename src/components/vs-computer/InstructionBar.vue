<script setup lang="ts">
import SuitText from './SuitText.vue'

defineProps<{
  /** Nothing is shown without a text, but the space is kept. */
  text: string
}>()
</script>

<template>
  <div class="instructions">
    <!-- kept, but hidden, without a text, so the game below does not jump -->
    <div class="buy-bar" :class="{ hidden: !text }">
      <b><SuitText :text="text" /></b>
      <div v-if="text" class="bar-buttons">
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
  /* as high with a line of text as with the buttons */
  min-height: 47px;
}
.buy-bar.hidden {
  visibility: hidden;
}
.bar-buttons {
  display: flex;
  flex-shrink: 0;
  margin-left: auto;
}
</style>
