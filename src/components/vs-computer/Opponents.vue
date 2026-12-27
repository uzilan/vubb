<script setup lang="ts">
defineProps<{
  /** All seats, the human's first. */
  players: { name: string; handCount: number }[]
  actor: number | null
}>()

/** The human's name is their account's full name; the boxes only have room for the first. */
const firstName = (name: string) => name.trim().split(/\s+/)[0]

const HUMAN_EMOJI = '🧑'
const COMPUTER_EMOJI = '🤖'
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
          <span class="opp-kind" aria-hidden="true">{{
            i === 0 ? HUMAN_EMOJI : COMPUTER_EMOJI
          }}</span>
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
  gap: 6px;
  margin-bottom: 8px;
}
.opponent {
  flex: 1 1 0;
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 6px;
  padding: 4px 6px;
}
.opponent.is-current {
  outline: 2px solid hsla(160, 100%, 37%, 1);
  background: hsla(160, 100%, 37%, 0.12);
}
.mini-pile {
  height: 30px;
}
/* 4 to 8 players: smaller boxes that wrap onto more rows. */
.compact .opponent {
  flex-basis: 80px;
  padding: 2px 6px;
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
.opp-kind {
  font-size: 0.8em;
}
.opp-count {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.65);
}
</style>
