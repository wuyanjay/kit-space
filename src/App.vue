<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { RouterView, useRouter } from 'vue-router'

import ToastHost from '@/components/ToastHost'
import { useAccountStore } from '@/stores/AccountStore'

import type { AuthenticationRefreshDetail } from '@/stores/AccountStore'

const router = useRouter()
const accountStore = useAccountStore()

function handleForceLogout(): void {
  accountStore.clearAuthenticationAction()
  void router.replace({
    name: 'login',
    query: { reason: 'session_expired' },
  })
}

function handleTokenRefreshed(event: Event): void {
  const customEvent = event as CustomEvent<AuthenticationRefreshDetail>

  accountStore.setAuthenticationAction(
    customEvent.detail.accessToken,
    customEvent.detail.user,
  )
}

window.addEventListener('auth:force-logout', handleForceLogout)
window.addEventListener('auth:token-refreshed', handleTokenRefreshed)

onBeforeUnmount(() => {
  window.removeEventListener('auth:force-logout', handleForceLogout)
  window.removeEventListener('auth:token-refreshed', handleTokenRefreshed)
})
</script>

<template>
  <RouterView />
  <ToastHost />
</template>

<style scoped>
</style>
