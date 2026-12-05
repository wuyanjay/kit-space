<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import type {
  RegistrationSuccessEmits,
  RegistrationSuccessProps,
} from '../type'

const props = withDefaults(defineProps<RegistrationSuccessProps>(), {
  resendCooldown: 0,
  isResending: false,
  resendError: '',
})

const emit = defineEmits<RegistrationSuccessEmits>()

const isResendCoolingDown = computed(() => props.resendCooldown > 0)
const isResendDisabled = computed(
  () => props.isResending || isResendCoolingDown.value,
)
const resendCooldownLabel = computed(
  () => `${props.resendCooldown} s 后才能重新发送`,
)

function handleResend(): void {
  emit('resend')
}

function handleRestart(): void {
  emit('restart')
}
</script>

<template>
  <section
    class="w-full border-4 border-primary bg-background"
    aria-labelledby="registration-success-title"
  >
    <header class="border-b-4 border-primary bg-primary p-6 text-on-primary">
      <h1
        id="registration-success-title"
        class="font-headline text-4xl font-extrabold sm:text-5xl"
      >
        注册成功
      </h1>
    </header>

    <div class="grid gap-6 p-6 sm:p-8">
      <div
        class="flex h-20 w-20 items-center justify-center border-4 border-primary bg-primary text-on-primary"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined text-5xl">mark_email_read</span>
      </div>

      <div class="space-y-3">
        <h2 class="font-headline text-3xl font-extrabold text-primary">
          请前往邮箱激活账户
        </h2>
        <p class="max-w-2xl font-body text-base leading-8 text-on-surface">
          激活邮件已发送至
          <strong class="break-all text-primary">{{ props.email }}</strong>
          。请打开邮件中的验证链接完成激活，激活后即可登录。
        </p>
      </div>

      <ol class="font-body text-sm text-on-surface">
        <li class="grid grid-cols-[64px_1fr] border-b-2 border-primary">
          <span
            class="flex items-center justify-center font-mono text-xs font-bold"
          >
            01
          </span>
          <span class="p-4">检查收件箱，并留意垃圾邮件文件夹。</span>
        </li>
        <li class="grid grid-cols-[64px_1fr] border-b-2 border-primary">
          <span
            class="flex items-center justify-center font-mono text-xs font-bold"
          >
            02
          </span>
          <span class="p-4">点击邮件中的链接，完成邮箱验证。</span>
        </li>
      </ol>

      <p
        v-if="props.resendError"
        class="border-2 border-error p-4 font-body text-sm leading-6 text-error"
        role="alert"
      >
        {{ props.resendError }}
      </p>

      <button
        class="restart-button relative flex w-full items-center justify-between overflow-hidden border-2 border-primary bg-primary px-6 py-3 font-headline text-base font-bold text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        type="button"
        @click="handleRestart"
      >
        <span>返回注册</span>
        <span class="font-mono text-xs">→</span>
      </button>
    </div>

    <footer class="grid border-t-4 border-primary sm:grid-cols-2">
      <button
        :class="[
          'resend-button relative flex w-full items-center overflow-hidden px-6 py-4 text-left font-bold focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary',
          { 'resend-button--cooldown': isResendCoolingDown },
        ]"
        type="button"
        :disabled="isResendDisabled"
        :aria-label="
          isResending
            ? '正在发送验证邮件'
            : isResendCoolingDown
              ? resendCooldownLabel
              : undefined
        "
        @click="handleResend"
      >
        <span
          v-if="props.isResending"
          class="resend-button__content w-full text-center font-body text-sm"
        >
          正在发送验证邮件
        </span>
        <span
          v-else-if="isResendCoolingDown"
          class="resend-button__content w-full text-center font-body text-sm"
        >
          {{ resendCooldownLabel }}
        </span>
        <template v-else>
          <span class="resend-button__content flex w-full items-center justify-between gap-4">
            <span class="font-body text-sm">未收到邮件？ 点击重发</span>
            <span class="font-mono text-xs">重新发送 →</span>
          </span>
        </template>
      </button>

      <RouterLink
        class="flex w-full items-center justify-between gap-4 border-t-2 border-primary px-6 py-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:border-t-0 sm:border-l-2"
        to="/login"
      >
        <span class="font-body text-sm">账户已激活？</span>
        <span class="font-mono text-xs font-bold">前往登录 →</span>
      </RouterLink>
    </footer>
  </section>
</template>

<style scoped>
.restart-button::after {
  position: absolute;
  right: 1.5rem;
  bottom: 0.5rem;
  left: 1.5rem;
  height: 0.25rem;
  background: var(--color-on-primary);
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 180ms ease;
}

.restart-button:hover::after,
.restart-button:focus-visible::after {
  transform: scaleX(1);
}

.resend-button {
  color: var(--color-primary);
  transition:
    color 180ms ease,
    background-color 180ms ease;
}

.resend-button:not(:disabled):hover {
  color: var(--color-on-primary);
  background: var(--color-primary);
}

.resend-button--cooldown {
  cursor: not-allowed;
  color: var(--color-primary);
  background: var(--color-primary);
}

.resend-button--cooldown::before {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: var(--color-background);
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  animation: resend-cooldown-progress 60s linear forwards;
}

.resend-button__content {
  position: relative;
  z-index: 1;
}

.resend-button--cooldown .resend-button__content {
  color: var(--color-primary);
  mix-blend-mode: difference;
}

@keyframes resend-cooldown-progress {
  to {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .restart-button::after {
    transition: none;
  }

  .resend-button--cooldown::before {
    animation: none;
    transform: scaleX(1);
  }
}
</style>
