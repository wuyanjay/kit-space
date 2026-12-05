<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { RouterLink, useRoute } from 'vue-router'

import BrandMark from '@/components/BrandMark'
import { useAccountStore } from '@/stores/AccountStore'

import type { SideNavigationEmits, SideNavigationProps } from '../type'

const props = defineProps<SideNavigationProps>()
const emit = defineEmits<SideNavigationEmits>()

const route = useRoute()
const accountStore = useAccountStore()
const { profile } = storeToRefs(accountStore)

function isItemActive(itemId: string): boolean {
  if (route.name === 'previewPost') {
    const from =
      typeof route.query.from === 'string'
        ? route.query.from
        : typeof route.query.source === 'string'
          ? route.query.source
          : ''
    if (from === 'home' && itemId === 'home') return true
    if (from === 'ranking' && itemId === 'ranking') return true
    if (
      (from === 'works' || from === 'author' || from === 'editor' || !from) &&
      itemId === 'works'
    ) {
      return true
    }
  }
  return false
}

function handleClose(): void {
  emit('close')
}
</script>

<template>
  <aside
    :class="[
      'side-navigation z-50 flex flex-col border-r-4 border-primary bg-background',
      { 'side-navigation--open': props.isOpen },
    ]"
    aria-label="主导航"
  >
    <div
      class="relative flex h-20 items-center justify-start border-b-4 border-primary px-6 md:px-8"
    >
      <BrandMark align="start" @click="handleClose" />

      <button
        class="absolute right-6 flex border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary md:hidden"
        type="button"
        aria-label="关闭导航菜单"
        @click="handleClose"
      >
        <span class="material-symbols-outlined" aria-hidden="true">close</span>
      </button>
    </div>

    <nav class="min-h-0 flex-1 overflow-y-auto" aria-label="内容导航">
      <ul>
        <li
          v-for="item in props.items"
          :key="item.id"
          class="border-b-4 border-primary"
        >
          <RouterLink
            class="navigation-entry flex items-center justify-between gap-3 px-8 py-6 font-headline text-2xl font-bold text-on-surface transition-colors hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            :class="{ 'navigation-entry--active': isItemActive(item.id) }"
            :to="item.to"
            exact-active-class="navigation-entry--active"
            @click="handleClose"
          >
            <span class="navigation-entry__content">
              <span class="material-symbols-outlined" aria-hidden="true">
                {{ item.icon }}
              </span>
              <span>{{ item.label }}</span>
            </span>

            <span
              v-if="item.badge && item.badge > 0"
              class="inline-flex min-h-7 min-w-7 shrink-0 items-center justify-center border-2 border-primary bg-primary px-2 font-mono text-xs font-bold leading-none text-on-primary"
              :aria-label="`${item.badge} 条未读消息`"
            >
              {{ item.badge > 99 ? '99+' : item.badge }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </nav>

    <section class="shrink-0 border-t-4 border-primary" aria-label="当前登录用户">
      <RouterLink
        class="group flex min-w-0 items-center gap-4 p-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary sm:p-6"
        to="/setting"
        @click="handleClose"
      >
        <img
          v-if="profile.avatarUrl"
          class="h-14 w-14 shrink-0 border-2 border-current object-cover"
          :src="profile.avatarUrl"
          :alt="`${profile.nickname}的头像`"
        />
        <span
          v-else
          class="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-current text-current"
          aria-hidden="true"
        >
          <span class="material-symbols-outlined block leading-none">person</span>
        </span>

        <div class="min-w-0">
          <p class="truncate font-headline text-base font-bold text-current">
            {{ profile.nickname }}
          </p>
          <p class="mt-1 truncate font-mono text-xs text-current opacity-80">
            @{{ profile.username }}
          </p>
        </div>
      </RouterLink>
    </section>
  </aside>
</template>

<style scoped>
.side-navigation {
  position: fixed;
  inset: 4px;
  width: calc(100% - 8px);
  transform: translateX(calc(-100% - 4px));
  transition: transform 180ms ease;
}

.side-navigation--open {
  transform: translateX(0);
}

.navigation-entry__content {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 16px;
}

.navigation-entry--active {
  color: var(--color-primary);
}

.navigation-entry--active .navigation-entry__content::after {
  position: absolute;
  right: 0;
  bottom: -8px;
  left: 0;
  height: 4px;
  background: currentColor;
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  animation: navigation-underline-reveal 220ms ease-out forwards;
}

@keyframes navigation-underline-reveal {
  to {
    transform: scaleX(1);
  }
}

@media (min-width: 768px) {
  .side-navigation {
    position: sticky;
    inset: auto;
    top: 0;
    align-self: start;
    width: 240px;
    height: 100vh;
    height: 100dvh;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .side-navigation {
    transition: none;
  }

  .navigation-entry--active .navigation-entry__content::after {
    animation: none;
    transform: scaleX(1);
  }
}
</style>
