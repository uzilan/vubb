<script setup lang="ts">
import { computed } from 'vue'
import { CButton } from '@coreui/vue/dist/esm/components/button'
import { useVsComputerStore } from '@/stores/VsComputerStore'
import InstructionsWrapper from '@/components/instructions/InstructionsWrapper.vue'
import ScoreTable from './ScoreTable.vue'

const emit = defineEmits<{
  quit: []
}>()

const store = useVsComputerStore()
// null once quit, until the parent removes this
const game = computed(() => store.game)
const isGameOver = computed(() => game.value?.phase.kind === 'gameOver')

/** Lowest total wins; ties share the win. */
const winners = computed(() => {
  const totals = (game.value?.players ?? []).map(({ name, scores }) => ({
    name,
    total: scores.reduce((sum, score) => sum + score, 0)
  }))
  const best = Math.min(...totals.map(({ total }) => total))
  return totals.filter(({ total }) => total === best).map(({ name }) => name)
})
</script>

<template>
  <div v-if="game" class="set-results">
    <div class="results-box">
      <template v-if="isGameOver">
        <h4 v-for="name in winners" :key="name" class="winner">
          {{ $t('message.vs.winner', { name }) }}
        </h4>
      </template>
      <ScoreTable
        :players="game.players"
        :dealer="game.dealer"
        :set-index="game.setIndex"
        :in-progress="false"
      />
      <div class="results-buttons">
        <template v-if="isGameOver">
          <CButton color="secondary" size="sm" @click="store.quit()">
            {{ $t('message.back') }}
          </CButton>
          <InstructionsWrapper />
          <CButton
            color="primary"
            size="sm"
            @click="store.start(game.players[0].name, game.players.length - 1)"
          >
            {{ $t('message.vs.playAgain') }}
          </CButton>
        </template>
        <template v-else>
          <CButton color="danger" size="sm" @click="emit('quit')">
            {{ $t('message.vs.quit') }}
          </CButton>
          <InstructionsWrapper />
          <CButton color="primary" size="sm" @click="store.nextSet()">
            {{ $t('message.vs.nextSet') }}
          </CButton>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.set-results {
  position: fixed;
  inset: 0;
  z-index: 12;
  display: flex;
  overflow: auto;
  padding: 8px;
  background: rgba(0, 0, 0, 0.3);
}
/* auto margins centre it, and unlike align-items still let a tall box scroll */
.results-box {
  margin: auto;
  width: 100%;
  max-width: 480px;
  box-sizing: border-box;
  padding: 10px;
  border-radius: 8px;
  background: white;
  color: #212529;
  text-align: center;
}
.results-buttons {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  white-space: nowrap;
}
/* like the buttons beside it: small, without an icon */
.results-buttons :deep(.instructions-button) {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}
.results-buttons :deep(.instructions-button .icon) {
  display: none;
}
</style>
