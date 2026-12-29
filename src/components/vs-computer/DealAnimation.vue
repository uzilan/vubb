<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

/** The whole deal, whatever the number of cards, and its parts, in ms. */
const TOTAL = 2000
const FLIGHT = 320
const FLIP = 250

const props = defineProps<{
  /** Number of players. */
  players: number
  /** Cards per player. */
  dealt: number
  /** The seat that gets the first card. */
  first: number
}>()

const emit = defineEmits<{
  /** The number of cards that have reached their players. */
  landed: [count: number]
  /** The cards are out, or the user skipped ahead. */
  done: []
}>()

const layer = ref<HTMLElement>()
const flights = ref<{ card: number; style: Record<string, string> }[]>([])
const timers: ReturnType<typeof setTimeout>[] = []

/** The centre of an element of the game, in the layer's own pixels, which may be zoomed. */
function centre(el: Element) {
  const origin = layer.value!.getBoundingClientRect()
  const zoom = origin.width / layer.value!.offsetWidth || 1
  const rect = el.getBoundingClientRect()
  const x = (rect.left + rect.width / 2 - origin.left) / zoom
  const y = (rect.top + rect.height / 2 - origin.top) / zoom
  return `${x}px, ${y}px`
}

/** Sends a card off. Measured for each card, as the layout settles while the images load. */
function launch(card: number) {
  const game = layer.value!.parentElement!
  const seat = (props.first + card) % props.players
  const pile = game.querySelector('.draw-pile img')
  const target = seat
    ? game.querySelectorAll('.opponent')[seat]
    : game.querySelectorAll('.hand-card')[Math.floor(card / props.players)]
  if (!pile || !target) return
  flights.value.push({
    card,
    style: {
      '--from': `translate(${centre(pile)})`,
      '--to': `translate(${centre(target)}) rotate(${seat ? 180 : 360}deg) scale(${seat ? 0.6 : 1.2})`
    }
  })
}

function land(card: number) {
  flights.value = flights.value.filter((flight) => flight.card !== card)
  emit('landed', card + 1)
}

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return emit('done')
  const count = props.players * props.dealt
  const step = (TOTAL - FLIGHT - FLIP) / (count - 1)
  for (let card = 0; card < count; card++) {
    timers.push(
      setTimeout(() => launch(card), card * step),
      setTimeout(() => land(card), card * step + FLIGHT)
    )
  }
  timers.push(setTimeout(() => emit('done'), TOTAL))
})
onUnmounted(() => timers.forEach(clearTimeout))
</script>

<template>
  <div
    ref="layer"
    class="deal"
    :style="{ '--flight': `${FLIGHT}ms` }"
    aria-hidden="true"
    @click="emit('done')"
  >
    <div v-for="{ card, style } in flights" :key="card" class="flying-card" :style="style"></div>
  </div>
</template>

<style scoped>
/* covers the game, so nothing in it can be tapped during the deal */
.deal {
  position: absolute;
  inset: 0;
  z-index: 5;
  overflow: hidden;
  cursor: pointer;
}
.flying-card {
  position: absolute;
  top: -23px;
  left: -17px;
  width: 34px;
  height: 47px;
  border: 2px solid #fff;
  border-radius: 4px;
  background: repeating-linear-gradient(45deg, #2a5db0 0 4px, #173d7a 4px 8px);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.4);
  animation: fly var(--flight) ease-out both;
}
@keyframes fly {
  from {
    transform: var(--from);
  }
  to {
    transform: var(--to);
  }
}
</style>
