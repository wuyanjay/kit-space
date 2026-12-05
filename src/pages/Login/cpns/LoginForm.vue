<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import type {
  LoginFormEmits,
  LoginFormProps,
} from '../type'

const props = withDefaults(defineProps<LoginFormProps>(), {
  mode: 'login',
  isSubmitting: false,
  submitError: '',
})

const emit = defineEmits<LoginFormEmits>()

const account = ref('')
const username = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const keepSignedIn = ref(false)
const rememberPassword = ref(false)
const agreeToTerms = ref(false)
const isPasswordVisible = ref(false)
const isConfirmPasswordVisible = ref(false)

const registerPasswordPattern =
  '^(?=.{8,}$)(?:(?=.*[A-Za-z])(?=.*[0-9])|(?=.*[A-Za-z])(?=.*[^A-Za-z0-9])|(?=.*[0-9])(?=.*[^A-Za-z0-9])).*$'
const passwordStrengthSegments = [
  { id: 'strength-1', level: 1, activeClass: 'opacity-25' },
  { id: 'strength-2', level: 2, activeClass: 'opacity-50' },
  { id: 'strength-3', level: 3, activeClass: 'opacity-75' },
  { id: 'strength-4', level: 4, activeClass: 'opacity-100' },
] as const

const isRegisterMode = computed(() => props.mode === 'register')
const formTitle = computed(() => (isRegisterMode.value ? '注册' : '登录'))
const submitLabel = computed(() => (isRegisterMode.value ? '确认注册' : '确认登录'))
const alternateRoute = computed(() =>
  isRegisterMode.value ? '/login' : '/register',
)
const alternatePrompt = computed(() =>
  isRegisterMode.value ? '已经拥有账户？' : '还没有账户？',
)
const alternateAction = computed(() =>
  isRegisterMode.value ? '返回登录' : '前往注册',
)
const passwordInputType = computed<'password' | 'text'>(() =>
  isPasswordVisible.value ? 'text' : 'password',
)
const confirmPasswordInputType = computed<'password' | 'text'>(() =>
  isConfirmPasswordVisible.value ? 'text' : 'password',
)
const passwordAutocomplete = computed(() =>
  isRegisterMode.value ? 'new-password' : 'current-password',
)
const passwordStrength = computed(() => {
  if (!password.value) {
    return 0
  }

  const categoryCount = [
    /[A-Za-z]/.test(password.value),
    /[0-9]/.test(password.value),
    /[^A-Za-z0-9]/.test(password.value),
  ].filter(Boolean).length

  return Math.min(
    4,
    Number(password.value.length >= 8) +
      categoryCount +
      Number(password.value.length >= 12),
  )
})
const passwordStrengthLabel = computed(() => {
  if (passwordStrength.value === 0) {
    return '输入密码以查看强度'
  }

  if (passwordStrength.value <= 1) {
    return '密码强度：较弱'
  }

  if (passwordStrength.value <= 3) {
    return '密码强度：中等'
  }

  return '密码强度：较强'
})

function handleTogglePassword(): void {
  isPasswordVisible.value = !isPasswordVisible.value
}

function handleToggleConfirmPassword(): void {
  isConfirmPasswordVisible.value = !isConfirmPasswordVisible.value
}

function handleSubmit(): void {
  emit('submit', {
    account: isRegisterMode.value ? undefined : account.value.trim(),
    username: isRegisterMode.value ? username.value.trim() : undefined,
    email: isRegisterMode.value ? email.value.trim() : undefined,
    password: password.value,
    confirmPassword: isRegisterMode.value ? confirmPassword.value : undefined,
    keepSignedIn: keepSignedIn.value,
    rememberPassword: rememberPassword.value,
    agreeToTerms: agreeToTerms.value,
  })
}

function handleForgotPassword(): void {
  emit('forgot-password')
}
</script>

<template>
  <form
    class="login-form w-full border-4 border-primary bg-background"
    @submit.prevent="handleSubmit"
  >
    <header class="border-b-4 border-primary bg-primary p-6 text-on-primary">
      <h1 class="font-headline text-5xl font-extrabold">
        {{ formTitle }}
      </h1>
    </header>

    <div class="space-y-6 p-6">
      <div class="grid gap-6">
        <label v-if="!isRegisterMode" class="block">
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
            v-model="account"
            class="mt-3 h-14 w-full border-2 border-primary bg-background px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none"
            type="email"
            name="account"
            autocomplete="email"
            placeholder="name@example.com"
            required
          />
        </label>

        <label v-if="isRegisterMode" class="block">
          <span class="flex items-center gap-3">
            <span
              class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
            >
              01
            </span>
            <span class="font-mono text-xs font-medium text-primary">
              用户名
            </span>
          </span>
          <input
            v-model="username"
            class="mt-3 h-14 w-full border-2 border-primary bg-background px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none"
            type="text"
            name="username"
            autocomplete="username"
            minlength="3"
            maxlength="30"
            pattern="[A-Za-z0-9_]{3,30}"
            placeholder="3-30个字符，仅限字母、数字和下划线"
            required
          />
        </label>

        <label v-if="isRegisterMode" class="block">
          <span class="flex items-center gap-3">
            <span
              class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
            >
              02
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

        <label class="block">
          <span class="flex items-center gap-3">
            <span
              class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
            >
              {{ isRegisterMode ? '03' : '02' }}
            </span>
            <span class="font-mono text-xs font-medium text-primary">
              密码
            </span>
          </span>

          <span
            class="mt-3 flex h-14 border-2 border-primary bg-background focus-within:border-4"
          >
            <input
              v-model="password"
              class="min-w-0 flex-1 bg-transparent px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:outline-none"
              :type="passwordInputType"
              name="password"
              :autocomplete="passwordAutocomplete"
              :minlength="isRegisterMode ? 8 : undefined"
              :pattern="isRegisterMode ? registerPasswordPattern : undefined"
              :placeholder="
                isRegisterMode
                  ? '至少8位，包含字母、数字和特殊字符中的两类'
                  : '请输入密码'
              "
              required
            />

            <button
              class="flex shrink-0 items-center border-l-2 border-primary px-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
              type="button"
              :aria-label="isPasswordVisible ? '隐藏密码' : '显示密码'"
              :aria-pressed="isPasswordVisible"
              @click="handleTogglePassword"
            >
              <span class="material-symbols-outlined" aria-hidden="true">
                {{ isPasswordVisible ? 'visibility_off' : 'visibility' }}
              </span>
            </button>
          </span>

          <template v-if="isRegisterMode">
            <span
              class="mt-3 grid grid-cols-4 gap-2"
              aria-hidden="true"
            >
              <span
                v-for="segment in passwordStrengthSegments"
                :key="segment.id"
                :class="[
                  'h-2 bg-primary transition-opacity',
                  segment.level <= passwordStrength
                    ? segment.activeClass
                    : 'opacity-10',
                ]"
              ></span>
            </span>
            <span class="mt-2 block font-body text-xs text-on-surface-variant">
              {{ passwordStrengthLabel }}
            </span>
          </template>
        </label>

        <label v-if="isRegisterMode" class="block">
          <span class="flex items-center gap-3">
            <span
              class="flex h-8 w-8 items-center justify-center bg-primary font-mono text-xs font-bold text-on-primary"
            >
              04
            </span>
            <span class="font-mono text-xs font-medium text-primary">
              确认密码
            </span>
          </span>
          <span
            class="mt-3 flex h-14 border-2 border-primary bg-background focus-within:border-4"
          >
            <input
              v-model="confirmPassword"
              class="min-w-0 flex-1 bg-transparent px-4 py-3 font-body text-base text-primary placeholder:text-on-surface-variant focus:outline-none"
              :type="confirmPasswordInputType"
              name="confirmPassword"
              autocomplete="new-password"
              placeholder="请再次输入密码"
              minlength="8"
              required
            />

            <button
              class="flex shrink-0 items-center border-l-2 border-primary px-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
              type="button"
              :aria-label="isConfirmPasswordVisible ? '隐藏确认密码' : '显示确认密码'"
              :aria-pressed="isConfirmPasswordVisible"
              @click="handleToggleConfirmPassword"
            >
              <span class="material-symbols-outlined" aria-hidden="true">
                {{ isConfirmPasswordVisible ? 'visibility_off' : 'visibility' }}
              </span>
            </button>
          </span>
        </label>
      </div>

      <div class="grid gap-3">
        <template v-if="!isRegisterMode">
          <label class="flex cursor-pointer items-center gap-3">
            <span class="relative h-5 w-5 shrink-0">
              <input
                v-model="keepSignedIn"
                class="peer absolute inset-0 h-5 w-5 cursor-pointer appearance-none border-2 border-primary bg-background checked:bg-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
                type="checkbox"
                name="keepSignedIn"
              />
              <span
                class="material-symbols-outlined pointer-events-none absolute inset-0 flex items-center justify-center text-base text-on-primary opacity-0 peer-checked:opacity-100"
                aria-hidden="true"
              >
                check
              </span>
            </span>
            <span class="font-body text-xs text-on-surface">
              保持登录
            </span>
          </label>

          <label class="flex cursor-pointer items-center gap-3">
            <span class="relative h-5 w-5 shrink-0">
              <input
                v-model="rememberPassword"
                class="peer absolute inset-0 h-5 w-5 cursor-pointer appearance-none border-2 border-primary bg-background checked:bg-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
                type="checkbox"
                name="rememberPassword"
              />
              <span
                class="material-symbols-outlined pointer-events-none absolute inset-0 flex items-center justify-center text-base text-on-primary opacity-0 peer-checked:opacity-100"
                aria-hidden="true"
              >
                check
              </span>
            </span>
            <span class="font-body text-xs text-on-surface">
              记住密码
            </span>
          </label>
        </template>

        <label
          :class="[
            'flex cursor-pointer gap-3',
            isRegisterMode ? 'items-start' : 'items-center',
          ]"
        >
          <span
            :class="[
              'relative h-5 w-5 shrink-0',
              { 'mt-0.5': isRegisterMode },
            ]"
          >
            <input
              v-model="agreeToTerms"
              class="peer absolute inset-0 h-5 w-5 cursor-pointer appearance-none border-2 border-primary bg-background checked:bg-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
              type="checkbox"
              name="agreeToTerms"
              required
            />
            <span
              class="material-symbols-outlined pointer-events-none absolute inset-0 flex items-center justify-center text-base text-on-primary opacity-0 peer-checked:opacity-100"
              aria-hidden="true"
            >
              check
            </span>
          </span>
          <span
            v-if="isRegisterMode"
            class="font-body text-xs leading-5 text-on-surface"
          >
            我已阅读并同意
            <span class="font-bold underline underline-offset-4">服务条款</span>
            和
            <span class="font-bold underline underline-offset-4">隐私政策</span>
            *
          </span>
          <span v-else class="font-body text-xs text-on-surface">
            同意服务条款与隐私政策
          </span>
        </label>
      </div>

      <button
        class="submit-button relative flex w-full items-center justify-between overflow-hidden border-2 border-primary bg-primary px-6 py-3 font-headline text-base font-bold text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-on-surface-variant"
        type="submit"
        :disabled="props.isSubmitting"
      >
        <span>{{ props.isSubmitting ? '正在提交' : submitLabel }}</span>
        <span class="font-mono text-xs">→</span>
      </button>

      <p
        v-if="props.submitError"
        class="border-2 border-error p-4 font-body text-sm leading-6 text-error"
        role="alert"
      >
        {{ props.submitError }}
      </p>
    </div>

    <footer class="grid border-t-4 border-primary sm:grid-cols-2">
      <button
        class="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        type="button"
        @click="handleForgotPassword"
      >
        <span class="font-body text-sm">忘记密码？</span>
        <span class="font-mono text-xs font-bold">找回密码 →</span>
      </button>

      <RouterLink
        class="flex w-full items-center justify-between gap-4 border-t-2 border-primary px-6 py-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:border-t-0 sm:border-l-2"
        :to="alternateRoute"
      >
        <span class="font-body text-sm">{{ alternatePrompt }}</span>
        <span class="font-mono text-xs font-bold">{{ alternateAction }} →</span>
      </RouterLink>
    </footer>
  </form>
</template>

<style scoped>
.submit-button::after {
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

.submit-button:hover::after,
.submit-button:focus-visible::after {
  transform: scaleX(1);
}

.login-form {
  min-width: 0;
}

@media (prefers-reduced-motion: reduce) {
  .submit-button::after {
    transition: none;
  }
}
</style>
