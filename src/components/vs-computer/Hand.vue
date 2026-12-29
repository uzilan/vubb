<script setup lang="ts">
import { computed, ref } from 'vue'
import Card from '@/components/instructions/Card.vue'
import type { Card as PlayingCard } from '@/game/cards'
import { useVsComputerStore, type SortMode } from '@/stores/VsComputerStore'

const DRAG_THRESHOLD = 8

const props = defineProps<{
  cards: PlayingCard[]
  selected: number | null
  hidden: number[]
  /** Cards that just came into the hand. */
  fresh: number[]
  /** How many of the cards have been dealt, while the deal is shown. */
  dealt?: number
}>()

const emit = defineEmits<{
  select: [id: number | null]
  reorder: [ids: number[]]
}>()

const store = useVsComputerStore()

const sortLabels: Record<SortMode, string> = {
  suit: 'message.vs.sortSuit',
  rank: 'message.vs.sortRank',
  custom: 'message.vs.sortCustom'
}

/** The user's own order is there to choose once they have dragged a card. */
const sortModes = computed<SortMode[]>(() =>
  store.customOrder.length ? ['suit', 'rank', 'custom'] : ['suit', 'rank']
)

const handEl = ref<HTMLElement>()
/** `order` is set once the pointer has moved far enough to count as a drag. */
const drag = ref<{ id: number; x: number; y: number; order: number[] | null } | null>(null)

const visibleCards = computed(() => {
  const order = drag.value?.order
  const cards = order
    ? order.flatMap((id) => props.cards.filter((card) => card.id === id))
    : props.cards
  return cards.filter((card) => !props.hidden.includes(card.id))
})

// The hand, not the card, captures the pointer: cards move in the DOM while dragging.
function onDown(event: PointerEvent, id: number) {
  try {
    handEl.value!.setPointerCapture(event.pointerId)
  } catch {
    // capture can fail for synthetic events; dragging still works without it
  }
  drag.value = { id, x: event.clientX, y: event.clientY, order: null }
}

function onMove(event: PointerEvent) {
  const current = drag.value
  if (!current) return
  const distance = Math.hypot(event.clientX - current.x, event.clientY - current.y)
  if (!current.order && distance < DRAG_THRESHOLD) return

  const all = [...handEl.value!.querySelectorAll<HTMLElement>('.hand-card')]
  // a pointer above or below the hand counts as in the first or last row
  const y = Math.min(
    Math.max(event.clientY, all[0].getBoundingClientRect().top),
    all[all.length - 1].getBoundingClientRect().bottom
  )
  // count the other cards that come before the pointer in reading order
  const others = all.filter((el) => Number(el.dataset.id) !== current.id)
  const index = others.filter((el) => {
    const rect = el.getBoundingClientRect()
    if (rect.bottom < y) return true
    return rect.top <= y && rect.left + rect.width / 2 < event.clientX
  }).length

  const order = (current.order ?? props.cards.map((card) => card.id)).filter(
    (id) => id !== current.id
  )
  const anchor = others[index]
  const insertAt = anchor ? order.indexOf(Number(anchor.dataset.id)) : order.length
  order.splice(insertAt, 0, current.id)
  current.order = order
}

function onUp() {
  const current = drag.value
  drag.value = null
  if (!current) return
  if (current.order) emit('reorder', current.order)
  else emit('select', current.id === props.selected ? null : current.id)
}
</script>

<template>
  <div class="hand">
    <div class="sort" role="radiogroup" :aria-label="$t('message.vs.sort')">
      <label v-for="mode in sortModes" :key="mode">
        <input
          type="radio"
          name="sort"
          :value="mode"
          :checked="store.sortMode === mode"
          @change="store.setSort(mode)"
        />{{ $t(sortLabels[mode]) }}
      </label>
    </div>
    <div
      ref="handEl"
      class="hand-cards"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="drag = null"
    >
      <div
        v-for="(card, i) in visibleCards"
        :key="card.id"
        class="hand-card"
        :class="{
          selected: card.id === selected,
          fresh: fresh.includes(card.id),
          undealt: dealt !== undefined && i >= dealt,
          dragging: drag?.order && drag.id === card.id
        }"
        :data-id="card.id"
        @pointerdown="onDown($event, card.id)"
      >
        <Card :code="card.code" height="64px" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.sort {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
  font-size: 12px;
  white-space: nowrap;
}
.sort label {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.sort input {
  margin: 0;
  accent-color: var(--vs-navy);
}
.hand-cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 2px;
  /* room for a selected card to be lifted without covering the radio buttons */
  margin: 14px 0 6px;
}
.hand-card {
  touch-action: none;
  cursor: pointer;
}
.hand-card :deep(img) {
  pointer-events: none;
  -webkit-user-drag: none;
  transition: transform 0.1s;
}
/* keeps its place, so the hand does not move as the cards arrive */
.hand-card.undealt {
  visibility: hidden;
}
/* a new card stands out wherever sorting put it */
.hand-card.fresh :deep(img) {
  outline: 3px solid var(--vs-cream);
  border-radius: 4px;
  box-shadow: 0 0 8px 4px var(--vs-cream);
}
/* lifts the image, not the card, whose box is measured for the drop position */
.hand-card.selected :deep(img) {
  transform: translateY(-10px);
  outline: 3px solid var(--vs-gold);
  border-radius: 4px;
}
.hand-card.dragging {
  opacity: 0.6;
  z-index: 2;
}
/* like the lift, so the measured boxes stay the same size */
.hand-card.dragging :deep(img) {
  transform: scale(1.08);
}
</style>
