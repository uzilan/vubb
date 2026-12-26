<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text: string }>()

// hearts and diamonds are red, like on the cards
const parts = computed(() => props.text.split(/([♥♦])/).filter(Boolean))
</script>

<template>
  <span v-for="(part, i) in parts" :key="i" :class="{ red: part === '♥' || part === '♦' }">{{
    part
  }}</span>
</template>

<style scoped>
.red {
  color: var(--suit-red, #d32f2f);
}
</style>
