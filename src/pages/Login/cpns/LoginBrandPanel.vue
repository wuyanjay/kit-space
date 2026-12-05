<script setup lang="ts">
import { RouterLink } from 'vue-router'

import BrandMark from '@/components/BrandMark'

import type {
  AuthMode,
  LoginBrandPanelProps,
  LoginFeatureItem,
  LoginModeNavItem,
} from '../type'

const props = withDefaults(defineProps<LoginBrandPanelProps>(), {
  mode: 'login',
})

const modeNavItems: LoginModeNavItem[] = [
  {
    mode: 'login',
    to: '/login',
    label: '用户登录',
    icon: 'login',
  },
  {
    mode: 'register',
    to: '/register',
    label: '注册账户',
    icon: 'person_add',
  },
  {
    mode: 'forgot-password',
    to: '/forgot-password',
    label: '找回密码',
    icon: 'lock_reset',
  },
]

const featureItems: LoginFeatureItem[] = [
  {
    index: '01',
    title: '深度长文',
    description: '专注技术与思想表达，支持结构化目录与沉浸式排版。',
  },
  {
    index: '02',
    title: '零算法流',
    description: '摒弃信息流推荐噪音，以纯粹网格回归文字本身。',
  },
  {
    index: '03',
    title: '草稿守护',
    description: '本地快照实时同步，断网或刷新亦可无缝续写。',
  },
]

function isNavItemActive(itemMode: AuthMode): boolean {
  if (itemMode === 'forgot-password' && props.mode === 'reset-password') {
    return true
  }
  return props.mode === itemMode
}
</script>

<template>
  <aside
    class="login-brand-panel flex flex-col border-b-4 border-primary bg-background md:border-r-4 md:border-b-0"
    aria-label="无言通行证导航与特性"
  >
    <div
      class="flex h-20 shrink-0 items-center justify-start px-6 md:border-b-4 md:border-primary md:px-8"
    >
      <BrandMark align="start" />
    </div>

    <nav class="hidden shrink-0 md:block" aria-label="通行证模式切换">
      <ul>
        <li
          v-for="item in modeNavItems"
          :key="item.mode"
          class="border-b-4 border-primary"
        >
          <RouterLink
            class="mode-entry flex items-center justify-between gap-3 px-8 py-5 font-headline text-xl font-bold text-on-surface transition-colors hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            :class="{ 'mode-entry--active': isNavItemActive(item.mode) }"
            :to="item.to"
          >
            <span class="mode-entry__content">
              <span class="material-symbols-outlined" aria-hidden="true">
                {{ item.icon }}
              </span>
              <span>{{ item.label }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </nav>

    <section
      class="hidden min-h-0 flex-1 flex-col justify-between overflow-y-auto p-6 md:flex"
      aria-label="无言平台特性"
    >
      <ul class="space-y-5">
        <li
          v-for="feature in featureItems"
          :key="feature.index"
          class="border-l-2 border-primary pl-4"
        >
          <div class="flex items-baseline gap-2">
            <span class="font-mono text-xs font-bold text-on-surface-variant">
              {{ feature.index }}
            </span>
            <h3 class="font-headline text-sm font-bold text-primary">
              {{ feature.title }}
            </h3>
          </div>
          <p class="mt-1 font-body text-xs leading-5 text-on-surface-variant">
            {{ feature.description }}
          </p>
        </li>
      </ul>
    </section>

    <footer
      class="hidden shrink-0 border-t-4 border-primary p-6 md:block"
      aria-label="社区寄语"
    >
      <p class="font-headline text-sm font-bold text-primary">
        独立长文创作社区
      </p>
      <p class="mt-1 font-body text-xs text-on-surface-variant">
        代码无声，逻辑有言
      </p>
    </footer>
  </aside>
</template>

<style scoped>
.mode-entry__content {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 14px;
}

.mode-entry--active {
  color: var(--color-primary);
}

.mode-entry--active .mode-entry__content::after {
  position: absolute;
  right: 0;
  bottom: -6px;
  left: 0;
  height: 4px;
  background: currentColor;
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  animation: mode-underline-reveal 220ms ease-out forwards;
}

@keyframes mode-underline-reveal {
  to {
    transform: scaleX(1);
  }
}

@media (min-width: 768px) {
  .login-brand-panel {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100dvh;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mode-entry--active .mode-entry__content::after {
    animation: none;
    transform: scaleX(1);
  }
}
</style>

