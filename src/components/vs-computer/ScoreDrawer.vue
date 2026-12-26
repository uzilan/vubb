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
  background: white;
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
  margin-bottom: 8px;
}
.close {
  font-size: 12px;
  border: 1px solid #bbb;
  border-radius: 4px;
  background: white;
  padding: 0 6px;
}
</style>
