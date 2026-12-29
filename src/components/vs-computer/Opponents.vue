<script setup lang="ts">
import PlayerIcon from './PlayerIcon.vue'

defineProps<{
  /** All seats, the human's first. */
  players: { name: string; handCount: number }[]
  actor: number | null
}>()

/** The human's name is their account's full name; the boxes only have room for the first. */
const firstName = (name: string) => name.trim().split(/\s+/)[0]
</script>

<template>
  <div class="opponents" :class="{ compact: players.length > 3 }">
    <div
      v-for="(player, i) in players"
      :key="i"
      class="opponent"
      :class="{ 'is-current': actor === i }"
    >
      <img src="/SVG-cards/pile.svg" class="mini-pile" alt="" />
      <div class="opp-info">
        <div class="opp-name">
          {{ firstName(player.name) }}
          <PlayerIcon :kind="i === 0 ? 'person' : 'robot'" />
        </div>
        <div class="opp-count">
          {{ $t('message.vs.cardCount', { n: player.handCount }, player.handCount) }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.opponents {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  margin-bottom: 8px;
  /* one band, as separate boxes look like buttons */
  background: var(--vs-navy);
  color: #fff;
}
.opponent {
  flex: 1 1 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
}
.opponent.is-current {
  background: rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 -3px var(--vs-gold);
}
.mini-pile {
  height: 30px;
}
/* 4 to 8 players: smaller boxes that wrap onto more rows. */
.compact .opponent {
  flex-basis: 80px;
  padding: 3px 10px 5px;
}
.compact .mini-pile {
  display: none;
}
.compact .opp-name {
  font-size: 13px;
}
.opp-info {
  flex: 1;
}
.opp-name {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  font-weight: 600;
}
.opp-count {
  font-size: 12px;
  opacity: 0.8;
}
</style>
