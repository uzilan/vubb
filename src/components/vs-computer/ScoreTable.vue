<script setup lang="ts">
import { computed } from 'vue'
import { cilChevronRight } from '@coreui/icons'
import { CIcon } from '@coreui/icons-vue'
import CellWithIcons from '@/components/boards/CellWithIcons.vue'
import { SET_ICONS } from './setIcons'

const props = defineProps<{
  players: { name: string; scores: number[] }[]
  dealer: number
  setIndex: number
  inProgress: boolean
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
        <td v-for="(icons, i) in SET_ICONS" :key="icons" :class="{ 'current-set': i === setIndex }">
          {{ cell(player.scores, i) }}
        </td>
        <td class="sum-col" :class="{ leader: sums[seat] === leaderSum }">{{ sums[seat] }}</td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
.score-table {
  width: 100%;
  border-collapse: collapse;
  text-align: center;
}
/* !important beats the page's blue background on every table element (App.vue) */
.score-table,
.score-table :is(thead, tbody, tr, th, td) {
  background-color: var(--vs-cream) !important;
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
  background-color: #f8d99b !important;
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
  color: var(--vs-green);
}
</style>
