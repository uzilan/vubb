<script setup lang="ts">
defineProps<{
  /** All seats; seat 0, the human, isn't shown. */
  players: { name: string; handCount: number }[]
  actor: number | null
}>()
</script>

<template>
  <div class="opponents" :class="{ compact: players.length > 4 }">
    <div
      v-for="(player, i) in players.slice(1)"
      :key="i"
      class="opponent"
      :class="{ 'is-current': actor === i + 1 }"
    >
      <img src="/SVG-cards/pile.svg" class="mini-pile" alt="" />
      <div>
        <div class="opp-name">{{ player.name }}</div>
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
/* Up to 7 opponents: smaller boxes that wrap onto more rows. */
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
.opp-name {
  font-weight: 600;
}
.opp-count {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.65);
}
</style>
