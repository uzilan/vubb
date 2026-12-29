<script setup lang="ts">
import ScoreTable from './ScoreTable.vue'

defineProps<{
  open: boolean
  players: { name: string; scores: number[] }[]
  dealer: number
  setIndex: number
  inProgress: boolean
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <div v-if="open" class="drawer-backdrop" @click="emit('close')"></div>
  <aside class="drawer" :class="{ open }">
    <div class="drawer-head">
      <b>{{ $t('message.vs.scores') }}</b>
      <button type="button" class="close" @click="emit('close')">{{ $t('message.close') }}</button>
    </div>
    <ScoreTable
      :players="players"
      :dealer="dealer"
      :set-index="setIndex"
      :in-progress="inProgress"
    />
  </aside>
</template>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 10;
}
.drawer {
  position: fixed;
  top: 0;
  right: 0;
  height: 100dvh;
  width: 480px;
  max-width: 100%;
  box-sizing: border-box;
  background: var(--vs-cream);
  color: var(--vs-ink);
  box-shadow: -4px 0 16px rgba(0, 0, 0, 0.2);
  transform: translateX(100%);
  transition: transform 0.2s ease;
  z-index: 11;
  padding: 10px;
  overflow: auto;
}
.drawer.open {
  transform: translateX(0);
}
/* closed, its shadow would still show at the edge of the screen */
.drawer:not(.open) {
  box-shadow: none;
}
.drawer-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  /* up to the edges of the drawer */
  margin: -10px -10px 8px;
  padding: 10px;
  background: var(--vs-navy);
  color: #fff;
}
.close {
  font-size: 12px;
  border: 0;
  border-radius: 4px;
  background: var(--vs-gold);
  color: var(--vs-ink);
  padding: 3px 8px;
}
</style>
