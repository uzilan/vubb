<template>
  <CHeader v-if="!vsActive" class="top-bar">
    <ResetWrapper />
    <CHeaderNav class="ms-auto">
      <Stats />
      <InstructionsWrapper />
      <Auth @logoutDone="playersStore.reset" />
    </CHeaderNav>
  </CHeader>

  <div class="content" :class="{ welcome: showWelcome, 'vs-active': vsActive }">
    <img v-if="showWelcome" src="/ubb.png" class="welcome-logo" alt="UBB" />
    <h1 v-if="showWelcome">{{ $t('message.welcome') }}</h1>

    <VsComputer v-if="vsActive" @back="vsOpen = false" />
    <template v-else-if="authStore.user">
      <CButton
        v-if="canPlayVs && vsStore.game && playersStore.players.length"
        color="success"
        class="play-vs"
        @click="openVs"
      >
        {{ $t('message.vs.resume') }}
      </CButton>
      <div v-if="!playersStore.players.length" class="players-wrapper">
        <div class="game-type-buttons">
          <div class="radio-group">
            <CFormCheck
              type="radio"
              name="boardType"
              :value="'normal-board'"
              :checked="activeTab === 'normal-board'"
              @change="activeTab = 'normal-board'"
              class="tab-radio"
            />
            <span class="radio-label">{{ $t('message.ubb') }}</span>
          </div>
          <div class="radio-group">
            <CFormCheck
              type="radio"
              name="boardType"
              :value="'long-board'"
              :checked="activeTab === 'long-board'"
              @change="activeTab = 'long-board'"
              class="tab-radio"
            />
            <span class="radio-label">{{ $t('message.longUbb') }}</span>
          </div>
          <div class="radio-group">
            <CFormCheck
              type="radio"
              name="boardType"
              :value="'longer-board'"
              :checked="activeTab === 'longer-board'"
              @change="activeTab = 'longer-board'"
              class="tab-radio"
            />
            <span class="radio-label">{{ $t('message.longerUbb') }}</span>
          </div>
        </div>
        <div v-if="canPlayVs" class="vs-start">
          <CFormSelect
            v-if="!vsStore.game"
            v-model="computers"
            class="vs-computers"
            :aria-label="$t('message.vs.computerPlayers')"
          >
            <option v-for="n in [2, 3, 4, 5, 6, 7]" :key="n" :value="String(n)">
              {{ $t('message.vs.computerCount', n) }}
            </option>
          </CFormSelect>
          <CButton color="success" class="play-vs" @click="openVs">
            {{ $t(vsStore.game ? 'message.vs.resume' : 'message.vs.play') }}
          </CButton>
        </div>
        <Players />
      </div>
      <WelcomeStats v-if="!playersStore.players.length" class="welcome-stats-bottom" />
      <div
        v-if="playersStore.players.length > 0 && !playersStore.namesConfirmed"
        class="players-wrapper"
      >
        <PlayerNames />
      </div>
      <div
        v-if="playersStore.players.length > 0 && playersStore.namesConfirmed"
        class="game"
        key="players.length"
      >
        <Boards :activeTab="activeTab" @saveGame="saveGame" />
      </div>
    </template>

    <GameSaved v-if="!vsActive" />
  </div>

  <div v-if="showWelcome" class="build-info">build {{ buildNumber }} · {{ buildDate }}</div>
</template>

<script setup lang="ts">
import Auth from '@/components/Auth.vue'
import firebase from 'firebase/compat/app'
import 'firebase/compat/auth'
import 'firebase/compat/firestore'
import Stats from '@/components/stats/Stats.vue'
import { useAuthStore } from '@/stores/AuthStore'
import { usePlayersStore } from '@/stores/PlayersStore'
import { firebaseConfig } from '@/credentials'
import InstructionsWrapper from '@/components/instructions/InstructionsWrapper.vue'
import ResetWrapper from '@/components/ResetWrapper.vue'
import { useGamesStore } from '@/stores/GamesStore'
import Players from '@/components/Players.vue'
import WelcomeStats from '@/components/WelcomeStats.vue'
import PlayerNames from '@/components/PlayerNames.vue'
import Boards from '@/components/boards/Boards.vue'
import GameSaved from '@/components/GameSaved.vue'
import VsComputer from '@/components/vs-computer/VsComputer.vue'
import { useVsComputerStore } from '@/stores/VsComputerStore'
import { CButton } from '@coreui/vue/dist/esm/components/button'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { User } from '@firebase/auth'
import { CFormCheck, CFormSelect } from '@coreui/vue/dist/esm/components/form'
import { CHeader, CHeaderNav } from '@coreui/vue/dist/esm/components/header'
// import { firebaseConfig } from '@/credentials-dev'

// Component name for linting
defineOptions({
  name: 'StartPage'
})

const authStore = useAuthStore()
const playersStore = usePlayersStore()
const gamesStore = useGamesStore()
const vsStore = useVsComputerStore()
const { t } = useI18n()
/** Vs computer is only offered to this account for now. */
const VS_COMPUTER_EMAIL = 'uzi.landsmann@gmail.com'
const canPlayVs = computed(() => authStore.user?.email === VS_COMPUTER_EMAIL)
/** Not persisted: a saved game waits behind its resume button. */
const vsOpen = ref(false)
/** Computer players in the next new game. */
const computers = ref('3')
/** The vs-computer table takes over the whole screen. */
const vsActive = computed(() => vsOpen.value && canPlayVs.value && !!vsStore.game)
const showWelcome = computed(() => !vsActive.value && !playersStore.players.length)
const activeTab = ref('normal-board')
const buildNumber = __BUILD_NUMBER__
const buildDate = __BUILD_DATE__

const saveGame = () => {
  gamesStore.saveGame(playersStore.game(firebase?.auth()?.currentUser?.displayName ?? 'N/A'))
  playersStore.reset()
}

/** Shows the table, dealing a game first if there is none. */
const openVs = () => {
  if (!vsStore.game)
    vsStore.start(authStore.user!.displayName || t('message.vs.you'), Number(computers.value))
  vsOpen.value = true
}

firebase.initializeApp(firebaseConfig)

// Listen for authentication state changes
onMounted(() => {
  firebase.auth().onAuthStateChanged((user) => {
    if (user) {
      // User is signed in
      authStore.user = user as User // Type assertion to handle Firebase compat types
      // Get the user's ID token for API calls if needed
      user.getIdToken().then((token) => {
        authStore.token = token
      })
    } else {
      // User is signed out
      authStore.user = null
      authStore.token = null
    }
  })
})
</script>

<style scoped lang="scss">
.content {
  padding: 0 8px;
}

/* Fill the screen below the header so the welcome stats sit at the bottom */
:global(#app:has(.content.welcome)) {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  box-sizing: border-box;
  padding-bottom: 0;
}

.content.welcome {
  flex: 1;
  display: flex;
  flex-direction: column;
}

/* the table fills the viewport on its own, so nothing may add to its height */
:global(#app:has(.content.vs-active)) {
  padding-bottom: 0;
}

.content.vs-active {
  padding: 0;
}

.play-vs {
  display: block;
  margin: 0 auto 16px;
}

.vs-start {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.vs-start .play-vs {
  margin: 0 0 16px;
}

.vs-computers {
  width: auto;
  height: fit-content;
}

.welcome-stats-bottom {
  margin-top: auto;
}

.top-bar {
  background-color: rgba(0, 0, 0, 0.15) !important;
  border-radius: 0 0 8px 8px;
  border-bottom: none !important;
  padding: 8px 12px;
  margin-bottom: 8px;
  gap: 8px;
  flex-wrap: nowrap !important;
}

.top-bar :deep(.header-nav) {
  align-items: center;
  gap: 8px;
  flex-wrap: nowrap;
  flex-shrink: 0;
}

.top-bar :deep(.btn) {
  font-size: 0.75rem !important;
  padding: 0.2rem 0.5rem !important;
  line-height: 1.4 !important;
  white-space: nowrap;
  flex-shrink: 0;
}

.top-bar :deep(.icon) {
  width: 14px !important;
  height: 14px !important;
}

.players-wrapper {
  width: 100%;
  text-align: center;
  padding: 10px 0;
}

.welcome-logo {
  display: block;
  margin: 10px auto 0;
  max-width: 400px;
  width: 40%;
}

@media (max-width: 430px) {
  .welcome-logo {
    width: 50%;
    max-width: 150px;
  }
}

@media (max-width: 430px) and (orientation: portrait) {
  .welcome-logo {
    margin-top: 8px;
  }
}

h1 {
  padding-top: 0;
}

.build-info {
  text-align: right;
  padding: 0 8px 2px;
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.5);
  pointer-events: none;
}

th,
.sum {
  font-weight: bolder;
}

.game {
  padding-top: 10px;
  display: grid;
  width: 100%;
}

.game-type-buttons {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-bottom: 16px;
}

.radio-group {
  display: flex;
  align-items: center;
  margin-right: 20px;
}

.radio-group:first-child {
  padding-left: 10px;
}

.tab-radio {
  margin-right: 0;
}

.radio-label {
  color: white;
  font-weight: normal;
  font-size: 14px;
  margin-left: 8px;
}

/* Chrome, Safari, Edge, Opera */
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

/* Firefox */
input[type='number'] {
  -moz-appearance: textfield;
}
</style>
