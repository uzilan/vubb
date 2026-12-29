<script setup lang="ts">
import SuitText from './SuitText.vue'

defineProps<{
  /** Nothing is shown without a text, but the space is kept. */
  text: string
  /** Shown in italics after the text. */
  note?: string
}>()
</script>

<template>
  <div class="instructions">
    <!-- kept, but hidden, without a text, so the game below does not jump -->
    <div class="buy-bar" :class="{ hidden: !text }">
      <b
        ><SuitText :text="text" /><i v-if="note">{{ ` ${note}` }}</i></b
      >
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
  justify-content: center;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  /* like the boxes of the players who are not to act */
  background: var(--vs-navy);
  color: #fff;
  border-radius: 6px;
  padding: 8px 12px;
  /* as high with a line of text as with the buttons */
  min-height: 47px;
}
.buy-bar :deep(:is(.red, .black)) {
  /* a light halo keeps the suits readable on the navy */
  text-shadow:
    0 0 2px #fff,
    0 0 2px #fff;
}
.buy-bar.hidden {
  visibility: hidden;
}
.bar-buttons {
  display: flex;
  flex-shrink: 0;
}
/* no gap for buttons that are not there, so the text is centered */
.bar-buttons:not(:has(*)) {
  display: none;
}
</style>
