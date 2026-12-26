<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { CButton } from '@coreui/vue'
import { actor, viewFor } from '@/game/state'
import { useVsComputerStore } from '@/stores/VsComputerStore'
import { cardLabel } from './cardLabel'
import Hand from './Hand.vue'
import InstructionBar from './InstructionBar.vue'
import Opponents from './Opponents.vue'
import { orderHand } from './orderHand'
import ScoreDrawer from './ScoreDrawer.vue'
import SetStrip from './SetStrip.vue'
import TableArea from './TableArea.vue'

const store = useVsComputerStore()
const { t } = useI18n()

const view = computed(() => (store.game ? viewFor(store.game, 0) : null))
const turn = computed(() => (store.game ? actor(store.game) : null))
/** What the human is being asked to do, if anything. */
const myPhase = computed(() => (turn.value === 0 ? store.game!.phase.kind : null))
const hand = computed(() =>
  view.value ? orderHand(view.value.hand, store.sortMode, store.customOrder) : []
)
const hasPlayed = computed(() => view.value?.players[0].hasPlayed ?? false)

const selected = ref<number | null>(null)
const canDiscard = computed(
  () => myPhase.value === 'play' && hand.value.some(({ id }) => id === selected.value)
)
// card ids are reused by the next deal
watch(
  () => store.game?.setIndex,
  () => (selected.value = null)
)
// a rejection is about the game as it was
watch(
  () => store.game,
  () => (store.error = null)
)

function reorder(ids: number[]) {
  store.setCustomOrder(ids)
  store.setSort('custom')
}

function tapDrawPile() {
  if (myPhase.value === 'draw') store.play({ type: 'drawPile' })
}

function tapDiscardPile() {
  if (myPhase.value === 'draw') {
    store.play({ type: 'takeDiscard' })
  } else if (canDiscard.value) {
    store.play({ type: 'discard', cardId: selected.value! })
    selected.value = null
  }
}

function startLayDown() {
  // Task 12: preview the possible lay-downs
}

const instruction = computed(() => {
  switch (myPhase.value) {
    case 'draw':
      return t('message.vs.hintDraw')
    case 'buying':
      return t('message.vs.buyQuestion', { card: cardLabel(view.value!.discardTop!.code) })
    case 'play':
      if (!hasPlayed.value) {
        return t(canDiscard.value ? 'message.vs.hintTapDiscard' : 'message.vs.hintSelect')
      }
      return t(
        canDiscard.value ? 'message.vs.hintTapSeriesOrDiscard' : 'message.vs.hintAddOrDiscard'
      )
    default:
      return ''
  }
})

const status = computed(() => {
  const last = store.game?.lastAction
  if (!last) return ''
  return t(`message.vs.action.${last.type}`, {
    name: store.game!.players[last.seat].name,
    card: last.cardCode ? cardLabel(last.cardCode) : ''
  })
})

const showScores = ref(false)
const inProgress = computed(
  () => view.value?.phase.kind !== 'setOver' && view.value?.phase.kind !== 'gameOver'
)

// the layout follows the window until the toggle is used
const forcedLandscape = ref<boolean | null>(null)
const windowLandscape = ref(false)
const measure = () =>
  (windowLandscape.value = window.innerWidth > window.innerHeight && window.innerHeight <= 600)
const isLandscape = computed(() => forcedLandscape.value ?? windowLandscape.value)

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
  store.resume()
})
onUnmounted(() => window.removeEventListener('resize', measure))
</script>

<template>
  <div v-if="view" class="vs" :class="{ landscape: isLandscape }">
    <button
      type="button"
      class="orient-toggle"
      :title="$t(isLandscape ? 'message.vs.toPortrait' : 'message.vs.toLandscape')"
      @click="forcedLandscape = !isLandscape"
    >
      {{ isLandscape ? '▯' : '▭' }}
    </button>
    <div class="top-row">
      <SetStrip class="strip" :set-index="store.game!.setIndex" />
      <button type="button" class="scores-btn" @click="showScores = true">
        {{ $t('message.vs.scores') }}
      </button>
    </div>
    <Opponents class="area-opponents" :players="view.players" :actor="turn" />
    <TableArea
      class="area-table"
      :table="view.table"
      :players="view.players.map(({ name }) => name)"
      :targets="[]"
      :choosing="null"
      :preview="null"
      :discard-top="view.discardTop"
      :draw-count="view.drawPileCount"
      :discard-offered="myPhase === 'buying'"
      :discard-active="canDiscard"
      @draw-pile="tapDrawPile"
      @discard-pile="tapDiscardPile"
    />
    <div class="area-status">
      <div class="status">{{ status }}</div>
      <div v-if="store.error" class="error">{{ $t(`message.vs.reason.${store.error}`) }}</div>
    </div>
    <Hand
      class="area-hand"
      :cards="hand"
      :selected="selected"
      :hidden="[]"
      :is-turn="turn === 0"
      @select="selected = $event"
      @reorder="reorder"
    />
    <InstructionBar class="area-actions" :text="instruction">
      <template v-if="myPhase === 'buying'">
        <CButton color="secondary" size="sm" @click="store.play({ type: 'pass' })">
          {{ $t('message.vs.pass') }}
        </CButton>
        <CButton color="primary" size="sm" @click="store.play({ type: 'buy' })">
          {{ $t('message.vs.buy') }}
        </CButton>
      </template>
      <CButton
        v-else-if="myPhase === 'play' && !hasPlayed"
        color="success"
        size="sm"
        @click="startLayDown"
      >
        {{ $t('message.vs.layDown') }}
      </CButton>
    </InstructionBar>
    <ScoreDrawer
      :open="showScores"
      :players="view.players"
      :dealer="store.game!.dealer"
      :set-index="store.game!.setIndex"
      :in-progress="inProgress"
      @close="showScores = false"
    />
  </div>
</template>

<style scoped>
.vs {
  position: relative;
  max-width: 420px;
  margin: 0 auto;
  padding: 8px;
  font-family: Roboto, 'Helvetica Neue', sans-serif;
  font-size: 14px;
  text-align: left;
  background: #3298dc;
  user-select: none;
}
.orient-toggle {
  position: absolute;
  top: 2px;
  left: 2px;
  z-index: 5;
  width: 22px;
  height: 22px;
  padding: 0;
  font-size: 13px;
  line-height: 1;
  border: 1px solid #bbb;
  border-radius: 4px;
  background: white;
  color: #555;
}
.top-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  padding-left: 20px;
}
.strip {
  flex: 1;
}
.scores-btn {
  font-size: 12px;
  border: 1px solid #bbb;
  border-radius: 4px;
  background: white;
  padding: 0 6px;
}
.status {
  text-align: center;
  min-height: 20px;
  font-style: italic;
}
.error {
  text-align: center;
  font-weight: 600;
  color: #7d1f14;
}

/* landscape: table left, info right, hand along the bottom */
.vs.landscape {
  max-width: 932px;
  height: 100dvh;
  max-height: 430px;
  box-sizing: border-box;
  padding: 4px 8px;
  display: grid;
  grid-template-columns: 1fr 290px;
  grid-template-rows: auto auto 1fr auto auto;
  grid-template-areas:
    'table header'
    'table opps'
    'table status'
    'hand hand'
    'actions actions';
  column-gap: 8px;
}
.landscape .top-row {
  grid-area: header;
  margin-bottom: 2px;
  padding-left: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.landscape .strip {
  flex: 1 1 100%;
  flex-wrap: nowrap;
  gap: 2px;
}
.landscape .area-opponents {
  grid-area: opps;
  margin-bottom: 4px;
}
.landscape .area-opponents :deep(.opponent) {
  padding: 2px 4px;
}
.landscape .area-opponents :deep(.mini-pile) {
  display: none;
}
.landscape .area-table {
  grid-area: table;
  min-height: 0;
}
.landscape .area-table :deep(.table-series) {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
}
.landscape .area-table :deep(.piles) {
  margin: 2px 0;
  gap: 12px;
}
.landscape .area-table :deep(.pile-img) {
  height: 60px;
}
.landscape .area-status {
  grid-area: status;
}
.landscape .status {
  font-size: 12px;
}
.landscape .area-hand {
  grid-area: hand;
  justify-self: start;
}
.landscape .area-hand :deep(.hand-head) {
  margin-top: 2px;
}
.landscape .area-hand :deep(.hand-cards) {
  flex-wrap: nowrap;
  overflow-x: auto;
  padding-top: 10px;
  margin: 0;
}
.landscape .area-actions {
  grid-area: actions;
  justify-self: center;
  margin-top: 2px;
}
</style>
