<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import { useAccountStore } from '@/stores/AccountStore'

import type {
  EmailVerificationContent,
  EmailVerificationStatus,
} from '../type'

const route = useRoute()
const accountStore = useAccountStore()

const verificationStatus = ref<EmailVerificationStatus>('loading')
const verificationError = ref('')
let verificationAttempt = 0

const token = computed(() => {
  const queryToken = route.query.token

  if (Array.isArray(queryToken)) {
    return queryToken[0]?.trim() ?? ''
  }

  return queryToken?.trim() ?? ''
})
const verificationContent = computed<EmailVerificationContent>(() => {
  if (verificationStatus.value === 'success') {
    return {
      title: '邮箱验证成功',
      description: '你的邮箱已完成验证，账户现已激活，可以登录并开始创作。',
      icon: 'check',
    }
  }

  if (verificationStatus.value === 'error') {
    return {
      title: '邮箱验证未完成',
      description: verificationError.value,
      icon: 'close',
    }
  }

  return {
    title: '正在验证邮箱',
    description: '正在确认邮件中的验证凭证，请保持当前页面打开。',
    icon: 'hourglass_top',
  }
})
const isLoading = computed(() => verificationStatus.value === 'loading')
const isSuccessful = computed(() => verificationStatus.value === 'success')
const canRetry = computed(() => verificationStatus.value === 'error' && Boolean(token.value))
const verificationStatusLabel = computed(() => {
  if (verificationStatus.value === 'success') {
    return '验证成功'
  }

  if (verificationStatus.value === 'error') {
    return '验证失败'
  }

  return '验证中'
})

function getErrorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : '验证请求未能完成，请稍后重试。'
}

async function verifyEmail(): Promise<void> {
  const currentAttempt = ++verificationAttempt

  if (!token.value) {
    verificationStatus.value = 'error'
    verificationError.value = '验证链接缺少必要凭证，请重新打开激活邮件中的完整链接。'
    return
  }

  verificationStatus.value = 'loading'
  verificationError.value = ''

  try {
    await accountStore.verifyEmailAction(token.value)

    if (currentAttempt === verificationAttempt) {
      verificationStatus.value = 'success'
    }
  } catch (error: unknown) {
    if (currentAttempt === verificationAttempt) {
      verificationStatus.value = 'error'
      verificationError.value = getErrorMessage(error)
    }
  }
}

function handleRetry(): void {
  void verifyEmail()
}

watch(token, () => {
  void verifyEmail()
}, { immediate: true })
</script>

<template>
  <main
    class="verify-email-page bg-background p-4 text-primary sm:p-8"
    :aria-busy="isLoading"
  >
    <section
      class="verification-card w-full max-w-3xl border-4 border-primary bg-background"
      aria-labelledby="verification-title"
    >
      <header
        class="flex items-center justify-between gap-4 border-b-4 border-primary px-5 py-4 sm:px-8"
      >
        <p class="font-body text-sm font-bold text-primary">
          邮箱验证
        </p>
        <p
          :class="[
            'px-3 py-2 font-body text-sm font-bold',
            verificationStatus === 'error'
              ? 'bg-error text-on-error'
              : 'text-primary',
          ]"
        >
          {{ verificationStatusLabel }}
        </p>
      </header>

      <div class="grid gap-8 p-6 sm:p-10">
        <div
          :class="[
            'flex h-20 w-20 items-center justify-center border-4 border-primary',
            isSuccessful ? 'bg-primary text-on-primary' : 'bg-background text-primary',
          ]"
          aria-hidden="true"
        >
          <span
            :class="[
              'material-symbols-outlined text-5xl',
              { 'verification-icon--loading': isLoading },
            ]"
          >
            {{ verificationContent.icon }}
          </span>
        </div>

        <div class="space-y-4" role="status" aria-live="polite">
          <h1
            id="verification-title"
            class="font-headline text-4xl font-extrabold leading-tight text-primary sm:text-5xl"
          >
            {{ verificationContent.title }}
          </h1>
          <p class="max-w-2xl font-body text-base leading-8 text-on-surface">
            {{ verificationContent.description }}
          </p>
        </div>

        <div v-if="isLoading" class="grid grid-cols-4 gap-2" aria-hidden="true">
          <span class="loading-cell loading-cell--one h-3 bg-primary"></span>
          <span class="loading-cell loading-cell--two h-3 bg-primary"></span>
          <span class="loading-cell loading-cell--three h-3 bg-primary"></span>
          <span class="loading-cell loading-cell--four h-3 bg-primary"></span>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <button
            v-if="canRetry"
            class="flex w-full items-center justify-between border-2 border-primary px-6 py-4 font-headline text-base font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            type="button"
            @click="handleRetry"
          >
            <span>重新验证</span>
            <span class="font-mono text-xs">→</span>
          </button>

          <div
            v-if="isLoading"
            class="flex w-full items-center justify-between border-2 border-primary px-6 py-4 text-on-surface-variant"
          >
            <span class="font-headline text-base font-bold">验证进行中</span>
            <span class="font-mono text-xs">请稍候</span>
          </div>

          <RouterLink
            v-if="!isLoading"
            :class="[
              'flex w-full items-center justify-between border-2 border-primary px-6 py-4 font-headline text-base font-bold transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary',
              !canRetry
                ? 'bg-primary text-on-primary sm:col-span-2'
                : 'bg-primary text-on-primary',
            ]"
            to="/login"
          >
            <span>前往登录</span>
            <span class="font-mono text-xs">→</span>
          </RouterLink>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.verify-email-page {
  position: relative;
  display: grid;
  min-height: 100vh;
  min-height: 100dvh;
  place-items: center;
  overflow: auto;
}

.verify-email-page::after {
  position: fixed;
  inset: 0;
  z-index: 100;
  border: 4px solid var(--color-primary);
  pointer-events: none;
  content: '';
}

.verification-card {
  margin-block: auto;
}

.verification-icon--loading {
  animation: verification-pulse 1.2s steps(2, end) infinite;
}

.loading-cell {
  animation: loading-sequence 1.2s steps(2, end) infinite;
}

.loading-cell--two {
  animation-delay: 150ms;
}

.loading-cell--three {
  animation-delay: 300ms;
}

.loading-cell--four {
  animation-delay: 450ms;
}

@keyframes verification-pulse {
  50% {
    opacity: 0.35;
  }
}

@keyframes loading-sequence {
  0%,
  100% {
    opacity: 0.15;
  }

  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .verification-icon--loading,
  .loading-cell {
    animation: none;
  }
}
</style>
