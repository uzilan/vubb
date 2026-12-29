<template>
  <CButton
    v-if="authStore.user"
    color="primary"
    :disabled="!playersStore.players.length"
    @click="showReset = true"
    class="reset-button"
    ><CIcon :icon="cilReload" class="me-1" />{{ $t('message.restart') }}
  </CButton>
  <CModal
    size="lg"
    alignment="center"
    :backdrop="true"
    :keyboard="false"
    :visible="showReset"
    @close="showReset = false"
  >
    <CModalHeader>
      <CModalTitle>{{ $t('message.resetCertainty') }}</CModalTitle>
    </CModalHeader>
    <CModalFooter>
      <CButton color="secondary" @click="showReset = false">{{ $t('message.cancel') }}</CButton>
      <CButton color="danger" @click="resetGame()">{{ $t('message.reset') }}</CButton>
    </CModalFooter>
  </CModal>
</template>

<script setup lang="ts">
import {
  CModal,
  CModalFooter,
  CModalHeader,
  CModalTitle
} from '@coreui/vue/dist/esm/components/modal'
import { CButton } from '@coreui/vue/dist/esm/components/button'
import { useAuthStore } from '@/stores/AuthStore'
import { usePlayersStore } from '@/stores/PlayersStore'
import { ref } from 'vue'
import CIcon from '@coreui/icons-vue'
import { cilReload } from '@coreui/icons'

const showReset = ref<boolean>(false)
const authStore = useAuthStore()
const playersStore = usePlayersStore()

const resetGame = () => {
  showReset.value = false
  playersStore.reset()
}
</script>

<style scoped>
</style>
