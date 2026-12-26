<script setup lang="ts">
import { computed } from 'vue'
import { cilChevronRight } from '@coreui/icons'
import { CIcon } from '@coreui/icons-vue'
import CellWithIcons from '@/components/boards/CellWithIcons.vue'
import { SET_ICONS } from './setIcons'

const props = defineProps<{
  open: boolean
  players: { name: string; scores: number[] }[]
  dealer: number
  setIndex: number
  inProgress: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const sums = computed(() =>
  props.players.map(({ scores }) => scores.reduce((sum, score) => sum + score, 0))
)
/** Lowest total wins. */
const leaderSum = computed(() => Math.min(...sums.value))

const cell = (scores: number[], set: number) =>
  scores[set] ?? (set === props.setIndex && props.inProgress ? '…' : '')
</script>

<template>
  <div v-if="open" class="drawer-backdrop" @click="emit('close')"></div>
  <aside class="drawer" :class="{ open }">
    <div class="drawer-head">
      <b>{{ $t('message.vs.scores') }}</b>
      <button type="button" class="close" @click="emit('close')">{{ $t('message.close') }}</button>
    </div>
    <table class="score-table">
      <thead>
        <tr>
          <th></th>
          <th class="name-col">{{ $t('message.name') }}</th>
          <CellWithIcons
            v-for="(icons, i) in SET_ICONS"
            :key="icons"
            :icons="icons"
            :class="{ 'current-set': i === setIndex }"
          />
          <th>{{ $t('message.sum') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(player, seat) in players" :key="seat">
          <td class="dealer-col">
            <CIcon v-if="seat === dealer" :icon="cilChevronRight" class="dealer-icon" />
          </td>
          <td class="name-col">{{ player.name }}</td>
          <td
            v-for="(icons, i) in SET_ICONS"
            :key="icons"
            :class="{ 'current-set': i === setIndex }"
          >
            {{ cell(player.scores, i) }}
          </td>
          <td class="sum-col" :class="{ leader: sums[seat] === leaderSum }">{{ sums[seat] }}</td>
        </tr>
      </tbody>
    </table>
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
.score-table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
}
/* !important beats the page's blue background on every table element (App.vue) */
.score-table,
.score-table :is(thead, tbody, tr, th, td) {
  background-color: white !important;
}
.score-table :is(th, td) {
  padding: 3px 4px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}
.score-table :deep(.icon) {
  width: 10px !important;
  height: 10px !important;
}
.score-table :is(th, td).current-set {
  background-color: #fff8e6 !important;
}
.score-table .name-col {
  text-align: left;
}
.dealer-col {
  width: 14px;
}
.score-table .dealer-col {
  padding: 0;
}
.dealer-icon {
  width: 12px !important;
  height: 12px !important;
}
.sum-col {
  font-weight: 600;
}
.leader {
  color: hsla(160, 100%, 30%, 1);
}
</style>
