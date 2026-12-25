<template>
  <div v-if="stats" class="welcome-stats">
    <div class="col" data-test="latest">
      <h2>{{ $t('message.latestWinners') }}</h2>
      <div v-for="(game, i) in stats.latest(3)" :key="i" class="stat-row">
        <span class="lbl">{{ shortDate(game.date) }}</span>
        <span class="name">{{ game.winner.name }}</span>
        <span class="val">{{ game.winner.points }}</span>
      </div>
    </div>
    <div class="col" data-test="best">
      <h2>{{ $t('message.bestOf') }}</h2>
      <div class="stat-row" :title="$t('message.winningLeague')">
        <span class="lbl">{{ $t('message.wins') }}</span>
        <span class="name">{{ topWinner.name }}</span>
        <span class="val">{{ topWinner.value }}</span>
      </div>
      <div class="stat-row" :title="$t('message.pointLeague')">
        <span class="lbl">{{ $t('message.highest') }}</span>
        <span class="name">{{ highest.name }}</span>
        <span class="val">{{ highest.value }}</span>
      </div>
      <div class="stat-row" :title="$t('message.lowestWinningPoints')">
        <span class="lbl">{{ $t('message.lowest') }}</span>
        <span class="name">{{ lowest.name }}</span>
        <span class="val">{{ lowest.points }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { DateTime } from 'luxon'
import { useGamesStore } from '@/stores/GamesStore'
import { Stats } from '@/components/stats/Stats'

const gamesStore = useGamesStore()

const stats = computed(() => (gamesStore.games?.length ? new Stats(gamesStore.games) : undefined))
const topWinner = computed(() => stats.value!.winners()[0])
const highest = computed(() => stats.value!.highests()[0])
const lowest = computed(() => stats.value!.lowests()[0])

const shortDate = (date: string) => DateTime.fromISO(date).toFormat('d/M')

onMounted(() => gamesStore.loadGames())
</script>

<style scoped>
.welcome-stats {
  display: flex;
  gap: 16px;
  width: 100%;
  max-width: 480px;
  margin: 0 auto;
  padding: 8px 4px 2px;
  color: white;
  text-align: left;
}

.col {
  flex: 1;
  min-width: 0;
}

.col + .col {
  border-left: 1px solid rgba(255, 255, 255, 0.25);
  padding-left: 16px;
}

h2 {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.75;
  margin: 0 0 4px;
  font-weight: 600;
}

.stat-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 0.85rem;
  padding: 4px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.stat-row:first-of-type {
  border-top: 0;
}

.lbl {
  font-size: 0.68rem;
  opacity: 0.7;
  width: 48px;
  flex-shrink: 0;
}

.name {
  font-weight: 600;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.val {
  font-variant-numeric: tabular-nums;
  opacity: 0.9;
}
</style>
