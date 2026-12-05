<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'

import { useAccountStore } from '@/stores/AccountStore'
import { usePostStore } from '@/stores/PostStore'

import ForgotPasswordForm from '../cpns/ForgotPasswordForm.vue'
import LoginBrandPanel from '../cpns/LoginBrandPanel.vue'
import LoginForm from '../cpns/LoginForm.vue'
import RegistrationSuccess from '../cpns/RegistrationSuccess.vue'
import ResetPasswordForm from '../cpns/ResetPasswordForm.vue'

import type {
  LoginCredentials,
  LoginPageProps,
  ResetPasswordPayload,
} from '../type'

const props = withDefaults(defineProps<LoginPageProps>(), {
  mode: 'login',
})

const route = useRoute()
const router = useRouter()
const accountStore = useAccountStore()
const postStore = usePostStore()
const { rankingPosts } = storeToRefs(postStore)

const isSubmitting = ref(false)
const submitError = ref('')
const isRegistrationComplete = ref(false)
const registeredEmail = ref('')
const resendCooldown = ref(0)
const isResending = ref(false)
const resendError = ref('')
const isRecoveryEmailSent = ref(false)
const recoveryEmail = ref('')
const isPasswordResetComplete = ref(false)
const loginStage = ref<HTMLElement | null>(null)
let resendTimerId: number | null = null

const isRegisterMode = computed(() => props.mode === 'register')
const isForgotPasswordMode = computed(() => props.mode === 'forgot-password')
const isResetPasswordMode = computed(() => props.mode === 'reset-password')
const resetToken = computed(() => {
  const queryToken = route.query.token

  if (Array.isArray(queryToken)) {
    return queryToken[0]?.trim() ?? ''
  }

  return queryToken?.trim() ?? ''
})
const pageLabel = computed(() =>
  isRegistrationComplete.value
    ? '账户激活'
    : isForgotPasswordMode.value
      ? '找回密码'
      : isResetPasswordMode.value
        ? '重置密码'
    : isRegisterMode.value
      ? '用户注册'
      : '用户登录',
)
const contextTitlePrimary = computed(() =>
  isRegistrationComplete.value
    ? '等待'
    : isForgotPasswordMode.value
      ? '找回'
      : isResetPasswordMode.value
        ? '重置'
    : isRegisterMode.value
      ? '创建'
      : '身份',
)
const contextTitleSecondary = computed(() =>
  isRegistrationComplete.value
    ? '激活'
    : isForgotPasswordMode.value
      ? '访问'
      : isResetPasswordMode.value
        ? '凭证'
    : isRegisterMode.value
      ? '身份'
      : '验证',
)
const contextDescription = computed(() =>
  isRegistrationComplete.value
    ? '账户已成功创建。完成邮箱验证后，你的身份坐标才会正式启用。'
    : isForgotPasswordMode.value
      ? '通过注册邮箱取回账户访问权，重置链接将在三十分钟后失效。'
      : isResetPasswordMode.value
        ? '建立新的账户凭证。完成后，所有旧登录会话都会立即失效。'
    : isRegisterMode.value
      ? '创建你的访问凭证，建立在无言独立出版系统中的身份坐标。'
      : '代码无声，逻辑有言。欢迎回来，继续书写属于你的独立表达。',
)

function formatCompactViews(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`
  }
  return String(count)
}

const topFiveRankingItems = computed(() => {
  const posts = Array.isArray(rankingPosts?.value) ? rankingPosts.value : []
  if (!posts.length) {
    return [
      { id: '01', postId: '', title: '数字时代的沉默：为何我们失去了深度交流的能力', views: '82K' },
      { id: '02', postId: '', title: '消解：现代建筑中的留白哲学', views: '45K' },
      { id: '03', postId: '', title: '数字排版的权力斗争', views: '38K' },
      { id: '04', postId: '', title: '算法时代的个人书写', views: '29.4K' },
      { id: '05', postId: '', title: '2024 年度无言宣言：文字是唯一的武器', views: '25.1K' },
    ]
  }

  return posts.slice(0, 5).map((post, index) => ({
    id: String(index + 1).padStart(2, '0'),
    postId: post._id,
    title: post.title,
    views: formatCompactViews(post.viewCount ?? 0),
  }))
})

function handleSelectTopPost(postId: string): void {
  if (!postId) {
    return
  }
  void router.replace({
    path: route.path,
    query: {
      ...route.query,
      redirect: `/previewPost/${postId}?from=ranking`,
    },
  })
}

function clearResendTimer(): void {
  if (resendTimerId !== null) {
    window.clearInterval(resendTimerId)
    resendTimerId = null
  }
}

function resetRegistrationState(): void {
  clearResendTimer()
  isSubmitting.value = false
  submitError.value = ''
  isRegistrationComplete.value = false
  registeredEmail.value = ''
  resendCooldown.value = 0
  isResending.value = false
  resendError.value = ''
  isRecoveryEmailSent.value = false
  recoveryEmail.value = ''
  isPasswordResetComplete.value = false
}

function scrollLoginStageToTop(): void {
  void nextTick(() => {
    loginStage.value?.scrollTo({ top: 0 })
  })
}

async function handleSubmit(credentials: LoginCredentials): Promise<void> {
  isSubmitting.value = true
  submitError.value = ''

  try {
    if (isRegisterMode.value) {
      if (!credentials.username || !credentials.email) {
        submitError.value = '请完整填写用户名和邮箱地址。'
        return
      }

      if (credentials.password !== credentials.confirmPassword) {
        submitError.value = '两次输入的密码不一致，请重新确认。'
        return
      }

      await accountStore.registerAccountAction({
        username: credentials.username,
        email: credentials.email,
        password: credentials.password,
      })
      registeredEmail.value = credentials.email
      isRegistrationComplete.value = true
      scrollLoginStageToTop()
      return
    }

    if (!credentials.account) {
      submitError.value = '请输入邮箱地址。'
      return
    }

    await accountStore.loginAccountAction({
      email: credentials.account,
      password: credentials.password,
      rememberMe: credentials.keepSignedIn || credentials.rememberPassword,
    })

    const redirect = route.query.redirect
    const target =
      typeof redirect === 'string' && redirect.startsWith('/')
        ? redirect
        : '/home'
    await router.replace(target)
  } catch {
    submitError.value = accountStore.authError ?? '请求失败，请稍后重试。'
  } finally {
    isSubmitting.value = false
  }
}

function startResendCooldown(): void {
  resendCooldown.value = 60
  clearResendTimer()
  resendTimerId = window.setInterval(() => {
    if (resendCooldown.value <= 1) {
      resendCooldown.value = 0
      clearResendTimer()
      return
    }

    resendCooldown.value -= 1
  }, 1_000)
}

async function handleResend(): Promise<void> {
  if (
    !registeredEmail.value ||
    resendCooldown.value > 0 ||
    isResending.value
  ) {
    return
  }

  isResending.value = true
  resendError.value = ''

  try {
    await accountStore.resendVerificationEmailAction(registeredEmail.value)
    startResendCooldown()
  } catch {
    resendError.value =
      accountStore.authError ?? '验证邮件发送失败，请稍后重试。'
  } finally {
    isResending.value = false
  }
}

function handleRestartRegistration(): void {
  resetRegistrationState()
}

function handleOpenForgotPassword(): void {
  void router.push('/forgot-password')
}

async function handleForgotPasswordSubmit(email: string): Promise<void> {
  if (!email) {
    submitError.value = '请输入邮箱地址。'
    return
  }

  isSubmitting.value = true
  submitError.value = ''

  try {
    await accountStore.forgotPasswordAction(email)
    recoveryEmail.value = email
    isRecoveryEmailSent.value = true
    scrollLoginStageToTop()
  } catch {
    submitError.value =
      accountStore.authError ?? '重置邮件发送失败，请稍后重试。'
  } finally {
    isSubmitting.value = false
  }
}

function handleRestartForgotPassword(): void {
  submitError.value = ''
  isRecoveryEmailSent.value = false
}

async function handleResetPasswordSubmit(
  payload: ResetPasswordPayload,
): Promise<void> {
  if (!resetToken.value) {
    submitError.value = '重置链接缺少必要凭证。'
    return
  }

  if (payload.password !== payload.confirmPassword) {
    submitError.value = '两次输入的密码不一致，请重新确认。'
    return
  }

  isSubmitting.value = true
  submitError.value = ''

  try {
    await accountStore.resetPasswordAction({
      token: resetToken.value,
      password: payload.password,
    })
    isPasswordResetComplete.value = true
    scrollLoginStageToTop()
  } catch {
    submitError.value = accountStore.authError ?? '密码重置失败，请稍后重试。'
  } finally {
    isSubmitting.value = false
  }
}

watch(
  [() => props.mode, () => route.query.token, () => route.query.reason],
  ([mode, , reason]) => {
    resetRegistrationState()

    if (mode === 'login' && reason === 'session_expired') {
      submitError.value = '登录状态已过期，请重新登录。'
    }
  },
  { immediate: true },
)

onMounted(() => {
  void postStore.fetchRankingPostsAction({ limit: 5 })
})

onBeforeUnmount(() => {
  clearResendTimer()
})
</script>

<template>
  <main class="login-page bg-background text-primary">
    <LoginBrandPanel :mode="props.mode" />

    <section class="login-main min-w-0">
      <header
        class="flex h-20 items-center justify-between border-b-4 border-primary px-6 sm:px-8"
      >
        <p class="font-mono text-xs text-on-surface-variant">
          WUYAN /
          <span class="font-body text-sm font-bold text-primary">{{ pageLabel }}</span>
        </p>

        <button
          class="contact-action relative flex cursor-pointer items-center gap-3 font-body text-sm font-bold text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
          type="button"
        >
          <span>联系我们</span>
          <span class="material-symbols-outlined" aria-hidden="true">mail</span>
        </button>
      </header>

      <div class="login-content">
        <section
          class="hidden min-h-0 border-r-4 border-primary xl:grid xl:grid-rows-2"
          aria-label="身份验证说明"
        >
          <div class="min-h-0 p-6">
            <h2 class="font-headline text-5xl font-extrabold leading-none text-primary">
              {{ contextTitlePrimary }}{{ contextTitleSecondary }}
            </h2>
            <p class="mt-6 font-body text-base leading-8 text-on-surface">
              {{ contextDescription }}
            </p>
          </div>

          <section
            class="flex min-h-0 flex-col border-t-4 border-primary p-6"
            aria-labelledby="popular-title"
          >
            <div class="flex items-baseline justify-between gap-2">
              <h3
                id="popular-title"
                class="font-headline text-2xl font-extrabold text-primary"
              >
                热门排行
              </h3>
              <span class="font-headline text-xs font-bold tracking-tight uppercase text-on-surface-variant">
                TOP 05
              </span>
            </div>

            <ol class="mt-4 min-h-0 flex-1 overflow-y-auto border-b-2 border-primary">
              <li
                v-for="item in topFiveRankingItems"
                :key="item.id"
                class="popular-item relative flex cursor-pointer items-center justify-between gap-3 overflow-hidden border-t-2 border-primary px-4 py-2.5"
                @click="handleSelectTopPost(item.postId)"
              >
                <div class="popular-item__content flex min-w-0 items-center gap-3">
                  <span class="shrink-0 font-headline text-xs font-extrabold">
                    {{ item.id }}
                  </span>
                  <span class="truncate font-body text-xs font-bold">
                    {{ item.title }}
                  </span>
                </div>
                <span class="popular-item__content shrink-0 font-headline text-xs font-bold tracking-tight uppercase opacity-75">
                  {{ item.views }}
                </span>
              </li>
            </ol>
          </section>
        </section>

        <section
          ref="loginStage"
          class="login-stage flex items-start justify-center p-4 sm:p-6 lg:p-8"
          :aria-label="pageLabel"
        >
          <div class="login-form-shell">
            <RegistrationSuccess
              v-if="isRegistrationComplete"
              :email="registeredEmail"
              :resend-cooldown="resendCooldown"
              :is-resending="isResending"
              :resend-error="resendError"
              @resend="handleResend"
              @restart="handleRestartRegistration"
            />
            <ForgotPasswordForm
              v-else-if="isForgotPasswordMode"
              :is-submitting="isSubmitting"
              :submit-error="submitError"
              :email-sent="isRecoveryEmailSent"
              :sent-email="recoveryEmail"
              @submit="handleForgotPasswordSubmit"
              @restart="handleRestartForgotPassword"
            />
            <ResetPasswordForm
              v-else-if="isResetPasswordMode"
              :is-submitting="isSubmitting"
              :submit-error="submitError"
              :has-token="Boolean(resetToken)"
              :is-complete="isPasswordResetComplete"
              @submit="handleResetPasswordSubmit"
            />
            <LoginForm
              v-else
              :mode="props.mode"
              :is-submitting="isSubmitting"
              :submit-error="submitError"
              @submit="handleSubmit"
              @forgot-password="handleOpenForgotPassword"
            />
          </div>
        </section>
      </div>
    </section>
  </main>
</template>

<style scoped>
.contact-action::after {
  position: absolute;
  right: 0;
  bottom: -0.5rem;
  left: 0;
  height: 0.25rem;
  background: currentColor;
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 180ms ease;
}

.contact-action:hover::after,
.contact-action:focus-visible::after {
  transform: scaleX(1);
}

.popular-item {
  transition: color 180ms ease;
}

.popular-item::before {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: var(--color-primary);
  content: '';
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 180ms ease;
}

.popular-item:hover {
  color: var(--color-on-primary);
}

.popular-item:hover::before {
  transform: scaleX(1);
}

.popular-item__content {
  position: relative;
  z-index: 1;
}

.login-page {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

.login-page::after {
  position: fixed;
  inset: 0;
  z-index: 100;
  border: 4px solid var(--color-primary);
  pointer-events: none;
  content: '';
}

.login-main {
  display: grid;
  grid-template-rows: 80px minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}

.login-content {
  min-height: 0;
  overflow: hidden;
}

.login-stage {
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}

.login-form-shell {
  flex: 0 0 auto;
  width: 100%;
  max-width: 880px;
  margin-block: auto;
}

@media (min-width: 768px) {
  .login-page {
    grid-template-columns: 240px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }

  .login-content {
    height: 100%;
  }
}

@media (min-width: 1280px) {
  .login-content {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .contact-action::after,
  .popular-item,
  .popular-item::before {
    transition: none;
  }
}
</style>
