<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import Card from '@/components/instructions/Card.vue'
import type { Card as PlayingCard } from '@/game/cards'
import type { Series } from '@/game/series'
import { rankSuitLabel } from './cardLabel'
import SuitText from './SuitText.vue'

const props = defineProps<{
  table: Series[]
  /** Names by seat. */
  players: string[]
  /** Ids of the series that can be tapped. */
  targets: number[]
  /** Id of the series a joker end is being chosen for. */
  choosing: number | null
  /** Series about to be laid down. */
  preview: { kind: Series['kind']; cards: PlayingCard[]; jokerLabel?: string | null }[] | null
  discardTop: PlayingCard | null
  drawCount: number
  discardOffered: boolean
  discardActive: boolean
  drawActive: boolean
}>()

const emit = defineEmits<{
  series: [id: number]
  drawPile: []
  discardPile: []
}>()

/** The computers first, the human last, next to the hand. */
const rows = computed(() =>
  props.players
    .map((_, i) => (i + 1) % props.players.length)
    .map((seat) => ({ seat, series: props.table.filter(({ owner }) => owner === seat) }))
    .filter(({ series }) => series.length)
)

const previewRow = ref<HTMLElement>()
watch(
  () => props.preview,
  async (preview) => {
    if (!preview) return
    await nextTick()
    previewRow.value?.scrollIntoView?.({ block: 'nearest' })
  }
)
</script>

<template>
  <div class="table-area">
    <div class="table-series">
      <div v-if="!table.length && !preview" class="empty">{{ $t('message.vs.emptyTable') }}</div>
      <div v-for="row in rows" :key="row.seat" class="owner-row">
        <span class="owner">{{ row.seat ? players[row.seat] : $t('message.vs.you') }}</span>
        <div class="owner-series">
          <div
            v-for="series in row.series"
            :key="series.id"
            class="series"
            :class="{ target: targets.includes(series.id), choosing: choosing === series.id }"
            @click="emit('series', series.id)"
          >
            <div class="series-cards">
              <Card v-for="card in series.cards" :key="card.id" :code="card.code" height="44px" />
            </div>
            <span v-if="series.kind === 'straight' && series.joker" class="joker-note"
              ><span class="joker-icon">🃏</span> =
              <SuitText :text="rankSuitLabel(series.joker.rank, series.joker.suit)"
            /></span>
          </div>
        </div>
      </div>
      <div v-if="preview" ref="previewRow" class="owner-row preview-row">
        <span class="owner">{{ $t('message.vs.you') }}</span>
        <div class="owner-series">
          <div v-for="(group, i) in preview" :key="i" class="series">
            <div class="series-cards">
              <Card v-for="card in group.cards" :key="card.id" :code="card.code" height="44px" />
            </div>
            <span v-if="group.jokerLabel" class="joker-note joker-strong"
              ><span class="joker-icon">🃏</span> = <SuitText :text="group.jokerLabel"
            /></span>
          </div>
        </div>
      </div>
    </div>
    <div class="piles">
      <div class="pile draw-pile" :class="{ active: drawActive }" @click="emit('drawPile')">
        <img src="/SVG-cards/pile.svg" class="pile-img" :alt="$t('message.vs.drawLabel')" />
        <div class="pile-label">{{ $t('message.vs.drawLabel') }} ({{ drawCount }})</div>
      </div>
      <div
        class="pile discard-pile"
        :class="{ offered: discardOffered, active: discardActive }"
        @click="emit('discardPile')"
      >
        <Card v-if="discardTop" :key="discardTop.id" :code="discardTop.code" height="70px" />
        <div v-else class="pile-empty"></div>
        <div class="pile-label">{{ $t('message.vs.discardLabel') }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.table-area {
  background: var(--vs-green);
  border-radius: 8px;
  padding: 6px;
  min-height: 90px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.table-series {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.empty {
  color: rgba(255, 255, 255, 0.8);
  text-align: center;
  padding: 24px 0;
}
.owner-row {
  /* the owner's name floats in the corner, leaving the width to the cards */
  position: relative;
  padding: 2px 0;
}
.owner-row + .owner-row {
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}
.preview-row {
  border: 2px dashed #fff !important;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.15);
  padding: 2px 4px;
}
.owner {
  position: absolute;
  top: 2px;
  right: 2px;
  z-index: 1;
  padding: 0 6px;
  border-radius: 7px;
  background: rgba(0, 0, 0, 0.3);
  font-size: 10px;
  line-height: 14px;
  color: #fff;
  pointer-events: none;
}
.owner-series {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.series {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2px;
  border-radius: 6px;
  border: 2px solid transparent;
}
.series.target {
  border-color: #fff;
  cursor: pointer;
}
.series.choosing {
  border-color: var(--vs-gold);
  background: var(--vs-cream);
}
.series-cards {
  display: flex;
  gap: 1px;
}
.joker-note {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
}
.joker-note :deep(:is(.red, .black)) {
  /* a light halo keeps the suits readable on the felt */
  text-shadow:
    0 0 2px #fff,
    0 0 2px #fff;
}
/* the joker emoji, white like the text */
.joker-icon {
  filter: grayscale(1) brightness(1.8);
}
.series.choosing .joker-icon {
  filter: none;
}
.series.choosing .joker-note {
  color: #000;
}
.joker-strong {
  font-weight: 600;
  color: #fff;
}
.piles {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin: 10px 0 4px;
}
.pile {
  text-align: center;
  padding: 4px;
  border-radius: 6px;
  border: 2px solid transparent;
}
.pile.active {
  border-color: var(--vs-gold);
  cursor: pointer;
}
.pile.offered {
  border-color: var(--vs-gold);
  background: var(--vs-cream);
}
.pile.offered .pile-label {
  color: #000;
}
.pile-img {
  height: 70px;
}
.pile-empty {
  width: 48px;
  height: 70px;
}
.pile-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
}
</style>
