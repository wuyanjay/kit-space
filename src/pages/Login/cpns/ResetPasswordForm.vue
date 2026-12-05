<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import type {
  ResetPasswordFormEmits,
  ResetPasswordFormProps,
} from '../type'

const props = withDefaults(defineProps<ResetPasswordFormProps>(), {
  isSubmitting: false,
  submitError: '',
  hasToken: false,
  isComplete: false,
})

const emit = defineEmits<ResetPasswordFormEmits>()

const password = ref('')
const confirmPassword = ref('')
const isPasswordVisible = ref(false)
const isConfirmPasswordVisible = ref(false)

const passwordInputType = computed<'password' | 'text'>(() =>
  isPasswordVisible.value ? 'text' : 'password',
)
const confirmPasswordInputType = computed<'password' | 'text'>(() =>
  isConfirmPasswordVisible.value ? 'text' : 'password',
)
const passwordPattern =
  '^(?=.{8,}$)(?:(?=.*[A-Za-z])(?=.*[0-9])|(?=.*[A-Za-z])(?=.*[^A-Za-z0-9])|(?=.*[0-9])(?=.*[^A-Za-z0-9])).*$'

function handleTogglePassword(): void {
  isPasswordVisible.value = !isPasswordVisible.value
}

function handleToggleConfirmPassword(): void {
  isConfirmPasswordVisible.value = !isConfirmPasswordVisible.value
}

function handleSubmit(): void {
  emit('submit', {
    password: password.value,
    confirmPassword: confirmPassword.value,
  })
}
</script>

<template>
  <section
    class="w-full border-4 border-primary bg-background"
    aria-labelledby="reset-password-title"
  >
    <header class="border-b-4 border-primary bg-primary p-6 text-on-primary">
      <h1
        id="reset-password-title"
        class="font-headline text-4xl font-extrabold sm:text-5xl"
      >
        重置密码
      </h1>
    </header>

    <div v-if="props.isComplete" class="grid gap-6 p-6 sm:p-8">
      <div
        class="flex h-20 w-20 items-center justify-center border-4 border-primary bg-primary text-on-primary"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined text-5xl">check</span>
      </div>
      <div class="space-y-3">
        <h2 class="font-headline text-3xl font-extrabold text-primary">
          密码重置成功
        </h2>
        <p class="font-body text-base leading-8 text-on-surface">
          新密码已经生效，所有旧登录会话均已失效。请使用新密码重新登录。
        </p>
      </div>
      <RouterLink
        class="flex w-full items-center justify-between border-2 border-primary bg-primary px-6 py-4 font-headline text-base font-bold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        to="/login"
      >
        <span>前往登录</span>
        <span class="font-mono text-xs">→</span>
      </RouterLink>
    </div>

    <div v-else-if="!props.hasToken" class="grid gap-6 p-6 sm:p-8">
      <div
        class="flex h-20 w-20 items-center justify-center border-4 border-error text-error"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined text-5xl">close</span>
      </div>
      <div class="space-y-3">
        <h2 class="font-headline text-3xl font-extrabold text-primary">
          重置链接无效
        </h2>
        <p class="font-body text-base leading-8 text-on-surface">
          当前链接缺少重置凭证，请重新打开邮件中的完整链接或重新申请。
        </p>
      </div>
      <RouterLink
        class="flex w-full items-center justify-between border-2 border-primary bg-primary px-6 py-4 font-headline text-base font-bold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        to="/forgot-password"
      >
        <span>重新申请</span>
        <span class="font-mono text-xs">→</span>
      </RouterLink>
    </div>

    <form v-else class="grid gap-6 p-6 sm:p-8" @submit.prevent="handleSubmit">
      <p class="font-body text-base leading-8 text-on-surface">
        设置新的账户密码。新密码至少 8 位，并包含字母、数字、特殊字符中的两类。
      </p>

      <label class="block">
        <span class="flex items-center gap-3">
          <span
            class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
          >
            01
          </span>
          <span class="font-mono text-xs font-medium text-primary">
            新密码
          </span>
        </span>
        <span class="mt-3 flex h-14 border-2 border-primary focus-within:border-4">
          <input
            v-model="password"
            class="min-w-0 flex-1 bg-transparent px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:outline-none"
            :type="passwordInputType"
            name="password"
            autocomplete="new-password"
            minlength="8"
            :pattern="passwordPattern"
            placeholder="输入新的账户密码"
            required
          />
          <button
            class="flex items-center border-l-2 border-primary px-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            type="button"
            :aria-label="isPasswordVisible ? '隐藏密码' : '显示密码'"
            @click="handleTogglePassword"
          >
            <span class="material-symbols-outlined" aria-hidden="true">
              {{ isPasswordVisible ? 'visibility_off' : 'visibility' }}
            </span>
          </button>
        </span>
      </label>

      <label class="block">
        <span class="flex items-center gap-3">
          <span
            class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
          >
            02
          </span>
          <span class="font-mono text-xs font-medium text-primary">
            确认密码
          </span>
        </span>
        <span class="mt-3 flex h-14 border-2 border-primary focus-within:border-4">
          <input
            v-model="confirmPassword"
            class="min-w-0 flex-1 bg-transparent px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:outline-none"
            :type="confirmPasswordInputType"
            name="confirmPassword"
            autocomplete="new-password"
            minlength="8"
            placeholder="再次输入新密码"
            required
          />
          <button
            class="flex items-center border-l-2 border-primary px-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            type="button"
            :aria-label="isConfirmPasswordVisible ? '隐藏确认密码' : '显示确认密码'"
            @click="handleToggleConfirmPassword"
          >
            <span class="material-symbols-outlined" aria-hidden="true">
              {{ isConfirmPasswordVisible ? 'visibility_off' : 'visibility' }}
            </span>
          </button>
        </span>
      </label>

      <p
        v-if="props.submitError"
        class="border-2 border-error p-4 font-body text-sm leading-6 text-error"
        role="alert"
      >
        {{ props.submitError }}
      </p>

      <button
        class="flex w-full items-center justify-between border-2 border-primary bg-primary px-6 py-4 font-headline text-base font-bold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-on-surface-variant"
        type="submit"
        :disabled="props.isSubmitting"
      >
        <span>{{ props.isSubmitting ? '正在重置' : '确认新密码' }}</span>
        <span class="font-mono text-xs">→</span>
      </button>
    </form>

    <footer class="border-t-4 border-primary">
      <RouterLink
        class="flex items-center justify-between px-6 py-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        to="/login"
      >
        <span class="font-body text-sm">返回身份验证</span>
        <span class="font-mono text-xs font-bold">返回登录 →</span>
      </RouterLink>
    </footer>
  </section>
</template>

<style scoped>
</style>
