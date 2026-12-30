<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { CButton } from '@coreui/vue'
import CIcon from '@coreui/icons-vue'
import { cilExitToApp, cilSpreadsheet } from '@coreui/icons'
import {
  CModal,
  CModalFooter,
  CModalHeader,
  CModalTitle
} from '@coreui/vue/dist/esm/components/modal'
import Card from '@/components/instructions/Card.vue'
import InstructionsWrapper from '@/components/instructions/InstructionsWrapper.vue'
import TopBar from '@/components/TopBar.vue'
import { isJoker, rankOf, suitOf, type Card as PlayingCard } from '@/game/cards'
import { findMaxLayDowns } from '@/game/combos'
import type { LayDownGroup, Move } from '@/game/moves'
import {
  checkStraight,
  checkTrio,
  extendSeries,
  straightJokerEnds,
  type JokerEnd,
  type Series
} from '@/game/series'
import { actor, SETS, viewFor } from '@/game/state'
import { useVsComputerStore } from '@/stores/VsComputerStore'
import { cardLabel, rankSuitLabel } from './cardLabel'
import DealAnimation from './DealAnimation.vue'
import Hand from './Hand.vue'
import InstructionBar from './InstructionBar.vue'
import SuitText from './SuitText.vue'
import Opponents from './Opponents.vue'
import { orderHand } from './orderHand'
import ScoreDrawer from './ScoreDrawer.vue'
import SetResults from './SetResults.vue'
import SetStrip from './SetStrip.vue'
import TableArea from './TableArea.vue'

const store = useVsComputerStore()
const { t } = useI18n()

const view = computed(() => (store.game ? viewFor(store.game, 0) : null))
const turn = computed(() => (store.game && !store.dealing ? actor(store.game) : null))
/** What the human is being asked to do, if anything. */
const myPhase = computed(() => (turn.value === 0 ? store.game!.phase.kind : null))
const hand = computed(() =>
  view.value ? orderHand(view.value.hand, store.sortMode, store.customOrder) : []
)
const hasPlayed = computed(() => view.value?.players[0].hasPlayed ?? false)

/** The cards that have reached their players, while the deal is shown. */
const landed = ref(0)
const firstSeat = computed(() => (store.game!.dealer + 1) % store.game!.players.length)
const dealtTo = (seat: number) => {
  const { length } = store.game!.players
  const place = (seat - firstSeat.value + length) % length
  return Math.ceil(Math.max(landed.value - place, 0) / length)
}
const boxes = computed(() =>
  view.value!.players.map((player, seat) =>
    store.dealing ? { ...player, handCount: dealtTo(seat) } : player
  )
)
/** The first discard is turned up when everyone has their cards. */
const discardTop = computed(() => {
  const { players, discardTop } = view.value!
  const cards = players.length * SETS[store.game!.setIndex].dealt
  return store.dealing && landed.value < cards ? null : discardTop
})

function endDeal() {
  landed.value = 0
  store.dealt()
}

const selected = ref<number | null>(null)
const selectedCard = computed(() => hand.value.find(({ id }) => id === selected.value))

/** The ways to lay down being previewed. */
const options = ref<LayDownGroup[][] | null>(null)
const previewIndex = ref(0)
/** A joker swap, not sent until the joker has a new series; `table` is as it looks meanwhile. */
const swap = ref<{
  seriesId: number
  cardId: number
  joker: PlayingCard
  table: Series[]
} | null>(null)
/** Id of the straight a joker end is being asked for. */
const choosing = ref<number | null>(null)

const canDiscard = computed(
  () => myPhase.value === 'play' && !options.value && !swap.value && !!selectedCard.value
)

function resetInput() {
  options.value = null
  swap.value = null
  choosing.value = null
}
// card ids are reused by the next deal
watch(
  () => store.game?.setIndex,
  () => (selected.value = null)
)
// anything half done is about the game as it was
watch(() => store.game, resetInput)

/** The cards of the latest pickup (a draw, or a buy with its extra card), so they can be spotted. */
const fresh = ref<number[]>([])
watch(
  () => [store.game?.setIndex, view.value?.hand.map(({ id }) => id) ?? []] as const,
  ([setIndex, ids], [oldSetIndex, oldIds]) => {
    // a new deal is all new; marking every card would mark none
    if (setIndex !== oldSetIndex) return void (fresh.value = [])
    const added = ids.filter((id) => !oldIds.includes(id))
    const gaveAway = oldIds.some((id) => !ids.includes(id))
    if (added.length) fresh.value = added
    else if (gaveAway) fresh.value = []
  }
)

function reorder(ids: number[]) {
  store.setCustomOrder(ids)
  store.setSort('custom')
}

function select(id: number | null) {
  selected.value = id
  if (!swap.value) choosing.value = null
}

function send(move: Move) {
  resetInput()
  selected.value = null
  store.play(move)
}

function tapDrawPile() {
  if (myPhase.value === 'draw') send({ type: 'drawPile' })
}

function tapDiscardPile() {
  if (myPhase.value === 'draw') send({ type: 'takeDiscard' })
  else if (canDiscard.value) send({ type: 'discard', cardId: selected.value! })
}

/** The ways to lay down; Lay down is only offered when there is one. */
const layDowns = computed(() =>
  myPhase.value === 'play' && !hasPlayed.value
    ? findMaxLayDowns(view.value!.hand, SETS[store.game!.setIndex])
    : []
)

function startLayDown() {
  if (!layDowns.value.length) return
  selected.value = null
  options.value = layDowns.value
  previewIndex.value = 0
}

function stepPreview(delta: number) {
  const { length } = options.value!
  previewIndex.value = (previewIndex.value + delta + length) % length
}

function cancelLayDown() {
  options.value = null
  selected.value = null
}

const preview = computed(() => {
  const groups = options.value?.[previewIndex.value]
  if (!groups) return null
  return groups.map(({ kind, cardIds, jokerEnd }) => {
    const cards = cardIds.map((id) => view.value!.hand.find((card) => card.id === id)!)
    const result = kind === 'trio' ? checkTrio(cards) : checkStraight(cards, jokerEnd)
    // the options are legal
    const { cards: ordered, joker } = result as Extract<typeof result, { ok: true }>
    return { kind, cards: ordered, jokerLabel: joker && rankSuitLabel(joker.rank, joker.suit) }
  })
})

const table = computed(() => swap.value?.table ?? view.value?.table ?? [])
/** The card looking for a series. */
const placing = computed(() => swap.value?.joker ?? selectedCard.value)

/** Whether `card` can be added, at one end or another. */
function accepts(series: Series, card: PlayingCard) {
  const result = extendSeries(series, [card])
  return result.ok || result.reason === 'jokerEndNeeded'
}

/** The swap of `card` for the joker in `source`, if there is one to make. */
function swapFor(source: Series, card: PlayingCard) {
  const slot = source.joker
  if (source.kind !== 'straight' || !slot) return null
  if (rankOf(card.code) !== slot.rank || suitOf(card.code) !== slot.suit) return null
  const joker = source.cards.find(({ id }) => id === slot.cardId)!
  const cards = source.cards.map((other) => (other === joker ? card : other))
  const swapped = view.value!.table.map((series) =>
    series === source ? { ...source, cards, joker: null } : series
  )
  // there is no way back, so the joker must have somewhere to go
  if (!swapped.some((series) => accepts(series, joker))) return null
  return { seriesId: source.id, cardId: card.id, joker, table: swapped }
}

const targets = computed(() => {
  const card = placing.value
  if (myPhase.value !== 'play' || !hasPlayed.value || !card) return []
  return table.value
    .filter((series) => accepts(series, card) || (!swap.value && swapFor(series, card)))
    .map(({ id }) => id)
})

/** Puts the card being placed in a series. */
function place(seriesId: number, jokerEnd?: JokerEnd) {
  if (swap.value) {
    const { seriesId: from, cardId } = swap.value
    send({ type: 'swapJoker', seriesId: from, cardId, jokerTo: { seriesId, jokerEnd } })
  } else {
    send({ type: 'addToSeries', seriesId, cardIds: [selected.value!], jokerEnd })
  }
}

function tapSeries(id: number) {
  if (!targets.value.includes(id)) return
  const series = table.value.find((found) => found.id === id)!
  const card = placing.value!
  const swapping = swap.value ? null : swapFor(series, card)
  if (swapping) {
    swap.value = swapping
    selected.value = null
  } else if (
    series.kind === 'straight' &&
    isJoker(card.code) &&
    straightJokerEnds([...series.cards, card]).length === 2
  ) {
    choosing.value = id
  } else {
    place(id)
  }
}

/** The cards the joker can stand for in the straight being chosen. */
const jokerEnds = computed(() => {
  const series = table.value.find(({ id }) => id === choosing.value)
  if (!series || !placing.value) return []
  const card = placing.value
  return (['low', 'high'] as const).map((end) => {
    const result = extendSeries(series, [card], end)
    const { joker } = result as Extract<typeof result, { ok: true }>
    return { end, label: rankSuitLabel(joker!.rank, joker!.suit) }
  })
})

const instruction = computed(() => {
  switch (myPhase.value) {
    case 'draw':
      return t('message.vs.hintDraw')
    case 'buying':
      return t('message.vs.buyQuestion', { card: cardLabel(view.value!.discardTop!.code) })
    case 'play':
      if (options.value) return t('message.vs.layDownConfirm')
      if (choosing.value !== null) return t('message.vs.jokerAs')
      if (swap.value) return t('message.vs.pickJokerTarget')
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

/** All actions of the game but the passes, the newest first. */
const status = computed(() => {
  // a game saved by an older version has no history
  const lines = (store.game?.history ?? [])
    .filter(({ type }) => type !== 'pass')
    .map(({ type, seat, cardCode }) =>
      t(`message.vs.action.${type}`, {
        name: store.game!.players[seat].name,
        card: cardCode ? cardLabel(cardCode) : ''
      })
    )
    .reverse()
  return store.dealing ? [t('message.vs.dealing'), ...lines] : lines
})

const showScores = ref(false)
const showQuit = ref(false)
const inProgress = computed(
  () => view.value?.phase.kind !== 'setOver' && view.value?.phase.kind !== 'gameOver'
)

// the layout follows the window
const isLandscape = ref(false)
// on a desktop window the whole game is scaled up to fill the height, and down again as the
// table fills, so the hand stays in view
const vsEl = ref<HTMLElement | null>(null)
const topBar = ref<InstanceType<typeof TopBar> | null>(null)
const zoom = ref(1)
const MAX_ZOOM = 2
/** The set the zoom last fitted; within a set the game only shrinks. */
let zoomedSet: number | undefined
/**
 * Growing back as the game gets shorter would loop: a row that wraps at one zoom fits at the
 * other, so the screen would flicker between two sizes. It grows again on a resize or a new set.
 */
const measure = (resized: boolean) => {
  const { innerWidth: width, innerHeight: height } = window
  isLandscape.value = width > height && height <= 600
  const el = vsEl.value
  // the bar above the game is not scaled
  const room = height - (topBar.value?.$el.getBoundingClientRect().height ?? 0)
  // offsetWidth and offsetHeight are the size before zooming
  const fit =
    el && width > height && height > 600
      ? Math.min(Math.max(Math.min(room / el.offsetHeight, width / el.offsetWidth), 1), MAX_ZOOM)
      : 1
  const setIndex = store.game?.setIndex
  if (fit < zoom.value || resized || setIndex !== zoomedSet) zoom.value = fit
  zoomedSet = setIndex
}
const onResize = () => measure(true)

// jsdom has no ResizeObserver
const observer =
  typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure(false))
watch(vsEl, (el, old) => {
  if (old) observer?.unobserve(old)
  if (el) observer?.observe(el)
})

onMounted(() => {
  measure(true)
  window.addEventListener('resize', onResize)
  store.resume()
})
onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  observer?.disconnect()
})
</script>

<template>
  <div v-if="view" class="vs-screen" :class="{ landscape: isLandscape }">
    <TopBar ref="topBar">
      <CButton color="primary" @click="showScores = true">
        <CIcon :icon="cilSpreadsheet" class="me-1" />{{ $t('message.vs.scores') }}
      </CButton>
      <InstructionsWrapper />
      <CButton color="primary" class="quit-btn" @click="showQuit = true">
        <CIcon :icon="cilExitToApp" class="me-1" />{{ $t('message.vs.quit') }}
      </CButton>
    </TopBar>
    <div
      ref="vsEl"
      class="vs"
      :class="{ landscape: isLandscape, dealing: store.dealing }"
      :style="{ zoom }"
    >
      <SetStrip class="strip" :set-index="store.game!.setIndex" />
      <Opponents class="area-opponents" :players="boxes" :actor="turn" />
      <TableArea
        class="area-table"
        :table="table"
        :players="view.players.map(({ name }) => name)"
        :targets="targets"
        :choosing="choosing"
        :preview="preview"
        :discard-top="discardTop"
        :draw-count="view.drawPileCount"
        :discard-offered="myPhase === 'buying'"
        :discard-active="myPhase === 'draw' || canDiscard"
        :draw-active="myPhase === 'draw'"
        @series="tapSeries"
        @draw-pile="tapDrawPile"
        @discard-pile="tapDiscardPile"
      />
      <div class="area-status" :style="{ '--older': view.players.length - 1 }">
        <!-- counted from the oldest, so a new line does not change the others -->
        <div
          v-for="(text, i) in status"
          :key="status.length - i"
          class="status"
          :class="{ older: i }"
        >
          <SuitText :text="text" />
        </div>
      </div>
      <Hand
        class="area-hand"
        :cards="hand"
        :selected="selected"
        :hidden="
          swap ? [swap.cardId] : (options?.[previewIndex].flatMap(({ cardIds }) => cardIds) ?? [])
        "
        :fresh="fresh"
        :dealt="store.dealing ? dealtTo(0) : undefined"
        @select="select"
        @reorder="reorder"
      />
      <InstructionBar
        class="area-actions"
        :text="instruction"
        :note="myPhase === 'buying' ? $t('message.vs.buyExtra') : undefined"
      >
        <template v-if="myPhase === 'buying'">
          <CButton color="secondary" size="sm" @click="send({ type: 'pass' })">
            {{ $t('message.vs.pass') }}
          </CButton>
          <CButton color="primary" size="sm" @click="send({ type: 'buy' })">
            {{ $t('message.vs.buy') }}
          </CButton>
        </template>
        <template v-else-if="options">
          <div v-if="options.length > 1" class="option-nav">
            <button type="button" class="nav-btn" @click="stepPreview(-1)">‹</button>
            <span>{{ previewIndex + 1 }}/{{ options.length }}</span>
            <button type="button" class="nav-btn" @click="stepPreview(1)">›</button>
          </div>
          <CButton color="secondary" size="sm" @click="cancelLayDown">
            {{ $t('message.vs.cancel') }}
          </CButton>
          <CButton
            color="primary"
            size="sm"
            @click="send({ type: 'layDown', groups: options[previewIndex] })"
          >
            {{ $t('message.vs.confirm') }}
          </CButton>
        </template>
        <template v-else-if="swap || choosing !== null">
          <Card v-if="swap" :key="swap.joker.id" :code="swap.joker.code" height="52px" />
          <CButton
            v-for="{ end, label } in jokerEnds"
            :key="end"
            color="primary"
            size="sm"
            @click="place(choosing!, end)"
          >
            {{ label }}
          </CButton>
          <CButton v-if="!swap" color="secondary" size="sm" @click="choosing = null">
            {{ $t('message.vs.cancel') }}
          </CButton>
        </template>
        <CButton v-else-if="layDowns.length" color="primary" size="sm" @click="startLayDown">
          {{ $t('message.vs.layDown') }}
        </CButton>
      </InstructionBar>
      <DealAnimation
        v-if="store.dealing"
        :players="view.players.length"
        :dealt="SETS[store.game!.setIndex].dealt"
        :first="firstSeat"
        @landed="landed = $event"
        @done="endDeal"
      />
      <ScoreDrawer
        :open="showScores"
        :players="view.players"
        :dealer="store.game!.dealer"
        :set-index="store.game!.setIndex"
        :in-progress="inProgress"
        @close="showScores = false"
      />
      <SetResults v-if="!inProgress" @quit="showQuit = true" />
      <CModal alignment="center" :visible="showQuit" @close="showQuit = false">
        <CModalHeader>
          <CModalTitle>{{ $t('message.vs.quitConfirm') }}</CModalTitle>
        </CModalHeader>
        <CModalFooter>
          <CButton color="secondary" @click="showQuit = false">{{ $t('message.cancel') }}</CButton>
          <CButton color="primary" @click="store.quit()">{{ $t('message.vs.quit') }}</CButton>
        </CModalFooter>
      </CModal>
    </div>
  </div>
</template>

<style scoped>
/* the game starts right below the bar, as every pixel counts here */
.vs-screen :deep(.top-bar) {
  margin-bottom: 0;
  background-color: var(--vs-navy) !important;
}
.vs-screen :deep(.btn-primary) {
  --cui-btn-color: var(--vs-ink);
  --cui-btn-bg: var(--vs-gold);
  --cui-btn-border-color: var(--vs-gold);
  --cui-btn-hover-color: var(--vs-ink);
  --cui-btn-hover-bg: #f0b54a;
  --cui-btn-hover-border-color: #f0b54a;
  --cui-btn-active-color: var(--vs-ink);
  --cui-btn-active-bg: #c98a18;
  --cui-btn-active-border-color: #c98a18;
  --cui-btn-focus-shadow-rgb: 227, 158, 34;
}
/* the popups, also the instructions, which the start screen shows in its own colours */
.vs-screen :deep(.modal-content) {
  background: var(--vs-cream);
  color: var(--vs-ink);
}
.vs-screen :deep(.modal-header) {
  background: var(--vs-navy);
  color: #fff;
}
.vs-screen :deep(.modal-header .btn-close) {
  filter: invert(1);
  opacity: 0.9;
}
.vs-screen :deep(:is(.modal-header, .modal-footer)) {
  border: 0;
}
.vs-screen :deep(:is(.modal-footer, .results-buttons) .btn-secondary) {
  --cui-btn-color: #fff;
  --cui-btn-bg: var(--vs-navy);
  --cui-btn-border-color: var(--vs-navy);
  --cui-btn-hover-color: #fff;
  --cui-btn-hover-bg: #00609f;
  --cui-btn-hover-border-color: #00609f;
  --cui-btn-active-color: #fff;
  --cui-btn-active-bg: #003a68;
  --cui-btn-active-border-color: #003a68;
}
.vs-screen :deep(.modal-body a) {
  color: var(--vs-navy);
}
.vs-screen :deep(.modal-body :is(.example, .pile)) {
  border-color: var(--vs-green);
  background: #fff;
}
.vs-screen :deep(.modal-body hr) {
  border-top-color: var(--vs-gold);
  opacity: 1;
}
/* !important beats the instructions' own */
.vs-screen :deep(.modal-body :is(table, thead, tbody, tr, th, td)) {
  background-color: transparent !important;
}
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
.strip {
  margin-bottom: 6px;
}
.area-actions :deep(.buy-bar) {
  flex-wrap: wrap;
  row-gap: 4px;
}
.area-actions :deep(.bar-buttons) {
  align-items: center;
  gap: 6px;
}
.option-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
.nav-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #bbb;
  border-radius: 6px;
  background: white;
  color: var(--vs-ink);
  font-size: 16px;
  line-height: 1;
}
.area-opponents {
  /* to the edges of the game, past its padding */
  margin-inline: -8px;
}
.area-status {
  /* in line with the text in the instruction bar */
  padding-left: 12px;
  /* a line per player, also before they fill up, so the hand does not move; the rest scrolls */
  height: calc(20px + var(--older) * 16px);
  overflow-y: auto;
  overscroll-behavior: contain;
}
/* always there where the browser lets it, to show that there is more */
.area-status::-webkit-scrollbar {
  width: 6px;
}
.area-status::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: var(--vs-navy);
}
.status {
  line-height: 20px;
  font-style: italic;
  /* darker, to stay readable on the blue */
  --suit-red: #a31515;
}
.status.older {
  font-size: 12px;
  line-height: 16px;
  opacity: 0.65;
}

/* during the deal, the user's cards pop up as they land and the first discard is turned over */
.dealing .area-hand :deep(.hand-card:not(.undealt)) {
  animation: pop 0.18s ease-out;
}
.dealing .area-table :deep(.discard-pile img) {
  animation: flip 0.25s ease-out;
}
@keyframes pop {
  from {
    opacity: 0;
    transform: translateY(-14px) scale(0.85);
  }
}
@keyframes flip {
  from {
    transform: rotateY(90deg);
  }
}

/* landscape: table left, info right, hand along the bottom */
.vs-screen.landscape {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}
.vs-screen.landscape :deep(.top-bar) {
  min-height: 0;
  padding-block: 3px;
}
.vs.landscape {
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 932px;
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
.landscape .strip {
  grid-area: header;
  margin-bottom: 2px;
  flex-wrap: nowrap;
  gap: 2px;
}
.landscape .strip :deep(.set-chip) {
  padding-inline: 2px;
}
.landscape .area-opponents {
  grid-area: opps;
  margin: 0 0 4px;
}
.landscape .area-opponents :deep(.opponent) {
  padding: 2px 6px 4px;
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
  /* fills what is left beside the table, without making it higher */
  height: auto;
  min-height: 0;
  contain: size;
}
.landscape .status {
  font-size: 12px;
}
.landscape .area-hand {
  grid-area: hand;
  justify-self: center;
  /* the cards scroll within the hand */
  max-width: 100%;
}
.landscape .area-hand :deep(.sort) {
  margin-top: 2px;
}
.landscape .area-hand :deep(.hand-cards) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  overflow-x: auto;
  /* room for a selected card to be lifted */
  padding-top: 14px;
  margin: 0;
}
/* centers the cards, but from the left when they overflow, so all can be scrolled to */
.landscape .area-hand :deep(.hand-card:first-child) {
  margin-left: auto;
}
.landscape .area-hand :deep(.hand-card:last-child) {
  margin-right: auto;
}
.landscape .area-actions {
  grid-area: actions;
  justify-self: center;
  margin-top: 2px;
}
</style>
