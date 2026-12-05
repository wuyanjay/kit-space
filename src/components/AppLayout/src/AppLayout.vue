<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterView } from 'vue-router'

import { useAccountStore } from '@/stores/AccountStore'
import { useMessageStore } from '@/stores/MessageStore'

import ScrollRail from '@/components/ScrollRail'
import SideNavigation from '@/components/SideNavigation'

import type { NavigationItem } from '@/components/SideNavigation'

const accountStore = useAccountStore()
const messageStore = useMessageStore()
const { isAuthenticated } = storeToRefs(accountStore)
const { unreadCount } = storeToRefs(messageStore)

const isNavigationOpen = ref(false)
const scrollProgress = ref(0)
const customScrollTarget = shallowRef<HTMLElement | null>(null)

const navigationItems = computed<NavigationItem[]>(() => [
  { id: 'home', label: '首页', icon: 'home', to: '/home' },
  { id: 'ranking', label: '排行', icon: 'trending_up', to: '/ranking' },
  { id: 'works', label: '我的', icon: 'book', to: '/works' },
  {
    id: 'messages',
    label: '消息',
    icon: 'mail',
    to: '/messages',
    badge: unreadCount.value,
  },
  { id: 'setting', label: '设置', icon: 'settings', to: '/setting' },
])

watch(
  isAuthenticated,
  (authenticated) => {
    if (authenticated) {
      void messageStore.fetchUnreadCountAction()
    } else {
      unreadCount.value = 0
    }
  },
  { immediate: true },
)

let pageResizeObserver: ResizeObserver | undefined

function handleUpdateScrollProgress(): void {
  const target = customScrollTarget.value
  const scrollableHeight = target
    ? target.scrollHeight - target.clientHeight
    : document.documentElement.scrollHeight - window.innerHeight
  const scrollOffset = target ? target.scrollTop : window.scrollY
  const nextProgress =
    scrollableHeight > 0 ? scrollOffset / scrollableHeight : 0

  scrollProgress.value = Math.min(1, Math.max(0, nextProgress))
}

function handleRegisterScrollTarget(target: HTMLElement | null): void {
  const previousTarget = customScrollTarget.value

  if (previousTarget === target) {
    handleUpdateScrollProgress()
    return
  }

  previousTarget?.removeEventListener('scroll', handleUpdateScrollProgress)

  if (previousTarget) {
    pageResizeObserver?.unobserve(previousTarget)
  }

  customScrollTarget.value = target
  target?.addEventListener('scroll', handleUpdateScrollProgress, {
    passive: true,
  })

  if (target) {
    pageResizeObserver?.observe(target)
  }

  handleUpdateScrollProgress()
}

function handleScrollToProgress(progress: number): void {
  const normalizedProgress = Math.min(1, Math.max(0, progress))
  const target = customScrollTarget.value
  scrollProgress.value = normalizedProgress

  if (target) {
    target.scrollTo({
      top: normalizedProgress * (target.scrollHeight - target.clientHeight),
      behavior: 'auto',
    })
    return
  }

  window.scrollTo({
    top:
      normalizedProgress *
      (document.documentElement.scrollHeight - window.innerHeight),
    behavior: 'auto',
  })
}

function handleToggleNavigation(): void {
  isNavigationOpen.value = !isNavigationOpen.value
}

function handleCloseNavigation(): void {
  isNavigationOpen.value = false
}

onMounted(() => {
  handleUpdateScrollProgress()
  window.addEventListener('scroll', handleUpdateScrollProgress, {
    passive: true,
  })
  window.addEventListener('resize', handleUpdateScrollProgress)

  pageResizeObserver = new ResizeObserver(handleUpdateScrollProgress)
  pageResizeObserver.observe(document.documentElement)

  if (customScrollTarget.value) {
    pageResizeObserver.observe(customScrollTarget.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleUpdateScrollProgress)
  window.removeEventListener('resize', handleUpdateScrollProgress)
  customScrollTarget.value?.removeEventListener(
    'scroll',
    handleUpdateScrollProgress,
  )
  pageResizeObserver?.disconnect()
})
</script>

<template>
  <div class="app-layout min-h-screen bg-background">
    <SideNavigation
      :is-open="isNavigationOpen"
      :items="navigationItems"
      @close="handleCloseNavigation"
    />

    <div class="min-w-0">
      <RouterView v-slot="{ Component }">
        <component
          :is="Component"
          @toggle-navigation="handleToggleNavigation"
          @register-scroll-target="handleRegisterScrollTarget"
        />
      </RouterView>
    </div>

    <ScrollRail
      :progress="scrollProgress"
      @scroll-to="handleScrollToProgress"
    />
  </div>
</template>

<style scoped>
.app-layout {
  position: relative;
  display: block;
}

.app-layout::after {
  position: fixed;
  inset: 0;
  z-index: 100;
  border: 4px solid var(--color-primary);
  pointer-events: none;
  content: '';
}

@media (min-width: 768px) {
  .app-layout {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
  }
}

@media (min-width: 1280px) {
  .app-layout {
    grid-template-columns: 240px minmax(0, 1fr) 64px;
  }
}
</style>
