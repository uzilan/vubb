<script setup lang="ts">
defineProps<{ kind: 'person' | 'robot' }>()
</script>

<!-- A person for the user, a robot for the computer players, in the colour of the text. -->
<template>
  <svg class="player-icon" :class="kind" viewBox="0 0 24 24" aria-hidden="true">
    <template v-if="kind === 'person'">
      <circle cx="12" cy="8" r="4.5" />
      <path d="M3.5 21c0-4.5 3.8-7 8.5-7s8.5 2.5 8.5 7" />
    </template>
    <template v-else>
      <rect x="4" y="9" width="16" height="11" rx="2.5" />
      <path d="M12 9V4M9 4h6M1.5 13v3M22.5 13v3M9 13.5v2M15 13.5v2" />
    </template>
  </svg>
</template>

<style scoped>
.player-icon {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.75;
}
</style>
