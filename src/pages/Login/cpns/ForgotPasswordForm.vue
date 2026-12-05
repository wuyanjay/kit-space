<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

import type {
  ForgotPasswordFormEmits,
  ForgotPasswordFormProps,
} from '../type'

const props = withDefaults(defineProps<ForgotPasswordFormProps>(), {
  isSubmitting: false,
  submitError: '',
  emailSent: false,
  sentEmail: '',
})

const emit = defineEmits<ForgotPasswordFormEmits>()

const email = ref('')

function handleSubmit(): void {
  emit('submit', email.value.trim())
}

function handleRestart(): void {
  email.value = props.sentEmail
  emit('restart')
}
</script>

<template>
  <section
    class="w-full border-4 border-primary bg-background"
    aria-labelledby="forgot-password-title"
  >
    <header class="border-b-4 border-primary bg-primary p-6 text-on-primary">
      <h1
        id="forgot-password-title"
        class="font-headline text-4xl font-extrabold sm:text-5xl"
      >
        忘记密码
      </h1>
    </header>

    <div v-if="props.emailSent" class="grid gap-6 p-6 sm:p-8">
      <div
        class="flex h-20 w-20 items-center justify-center border-4 border-primary bg-primary text-on-primary"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined text-5xl">forward_to_inbox</span>
      </div>

      <div class="space-y-3">
        <h2 class="font-headline text-3xl font-extrabold text-primary">
          重置邮件已发送
        </h2>
        <p class="font-body text-base leading-8 text-on-surface">
          如果
          <strong class="break-all text-primary">{{ props.sentEmail }}</strong>
          对应的账户存在，你将收到一封密码重置邮件。链接在 30 分钟内有效。
        </p>
      </div>

      <button
        class="flex w-full items-center justify-between border-2 border-primary px-6 py-4 font-headline text-base font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        type="button"
        @click="handleRestart"
      >
        <span>更换邮箱</span>
        <span class="font-mono text-xs">→</span>
      </button>
    </div>

    <form v-else class="grid gap-6 p-6 sm:p-8" @submit.prevent="handleSubmit">
      <p class="font-body text-base leading-8 text-on-surface">
        输入注册时使用的邮箱地址，我们会向该邮箱发送密码重置链接。
      </p>

      <label class="block">
        <span class="flex items-center gap-3">
          <span
            class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
          >
            01
          </span>
          <span class="font-mono text-xs font-medium text-primary">
            邮箱地址
          </span>
        </span>
        <input
          v-model="email"
          class="mt-3 h-14 w-full border-2 border-primary bg-background px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none"
          type="email"
          name="email"
          autocomplete="email"
          placeholder="name@example.com"
          required
        />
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
        <span>{{ props.isSubmitting ? '正在发送' : '发送重置邮件' }}</span>
        <span class="font-mono text-xs">→</span>
      </button>
    </form>

    <footer class="grid border-t-4 border-primary sm:grid-cols-2">
      <RouterLink
        class="flex items-center justify-between px-6 py-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        to="/login"
      >
        <span class="font-body text-sm">想起密码？</span>
        <span class="font-mono text-xs font-bold">返回登录 →</span>
      </RouterLink>
      <RouterLink
        class="flex items-center justify-between border-t-2 border-primary px-6 py-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:border-t-0 sm:border-l-2"
        to="/register"
      >
        <span class="font-body text-sm">还没有账户？</span>
        <span class="font-mono text-xs font-bold">前往注册 →</span>
      </RouterLink>
    </footer>
  </section>
</template>

<style scoped>
</style>
