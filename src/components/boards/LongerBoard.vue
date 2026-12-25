<template>
  <CTable>
    <CTableHead>
      <CTableRow>
        <CTableHeaderCell scope="col" class="name">{{ $t('message.name') }}</CTableHeaderCell>
        <CTableHeaderCell scope="col">oo</CTableHeaderCell>
        <CTableHeaderCell scope="col">o-</CTableHeaderCell>
        <CTableHeaderCell scope="col">--</CTableHeaderCell>
        <CTableHeaderCell scope="col">ooo</CTableHeaderCell>
        <CTableHeaderCell scope="col">oo-</CTableHeaderCell>
        <CTableHeaderCell scope="col">o--</CTableHeaderCell>
        <CTableHeaderCell scope="col">---</CTableHeaderCell>
        <CTableHeaderCell scope="col">oooo</CTableHeaderCell>
        <CTableHeaderCell scope="col">ooo-</CTableHeaderCell>
        <CTableHeaderCell scope="col">oo--</CTableHeaderCell>
        <CTableHeaderCell scope="col">o---</CTableHeaderCell>
        <CTableHeaderCell scope="col">----</CTableHeaderCell>
        <CTableHeaderCell scope="col">{{ $t('message.sum') }}</CTableHeaderCell>
      </CTableRow>
    </CTableHead>
    <CTableBody>
      <CTableRow v-for="(player, playerIndex) in playersStore.players" :key="playerIndex">
        <CTableDataCell>
          {{ player.name }}
        </CTableDataCell>
        <CTableDataCell v-for="(point, pointIndex) in player.longerPoints" v-bind:key="pointIndex">
          <CFormInput
            type="text"
            inputmode="numeric"
            pattern="[0-9]*"
            id="numberOfPlayers"
            label=""
            placeholder=""
            :disabled="pointIndex > firstUnplayedIndex"
            v-model="player.longerPoints[pointIndex]"
            key="pointIndex"
          />
        </CTableDataCell>
        <CTableDataCell class="sum">{{ sum(player) }}</CTableDataCell>
      </CTableRow>
    </CTableBody>
  </CTable>
</template>
<script setup lang="ts">
import {
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow
} from '@coreui/vue'
import { CFormInput } from '@coreui/vue/dist/esm/components/form'
import type { Player } from '@/models/Player'
import { computed, ref, watch } from 'vue'
import { usePlayersStore } from '@/stores/PlayersStore'

// Component name for linting
defineOptions({
  name: 'LongerGameBoard'
})

const playersStore = usePlayersStore()

const sum = (player: Player): number => {
  return player.longerPoints.reduce((curr: number, acc: number) => Number(acc) + Number(curr), 0)
}

// A column can only be filled in once every earlier column has at least one result
const firstUnplayedIndex = computed(() => {
  const index = playersStore.players[0].longerPoints.findIndex(
    (_, i) => !playersStore.players.some((player) => Number(player.longerPoints[i]) > 0)
  )
  return index === -1 ? playersStore.players[0].longerPoints.length : index
})

const lastGamePlayed = ref<boolean>(false)

watch(
  playersStore.players,
  () => {
    const lasts = playersStore.players.map((player) => player.longerPoints[12])
    const registeredLasts = lasts.filter((points) => points > 0)
    lastGamePlayed.value = registeredLasts.length > 0
  },
  {
    deep: true,
    immediate: true
  }
)
</script>
<style scoped>
.name {
  min-width: 100px;
}

input {
  padding-left: 0 !important;
  padding-right: 0 !important;
}
th {
  white-space: nowrap;
  font-size: 9pt;
}

td {
  padding-left: 2px !important;
  padding-right: 2px !important;
  vertical-align: middle;
}

.sum {
  font-weight: bold;
}
</style>
