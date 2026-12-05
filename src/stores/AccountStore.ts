import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import {
  ApiError,
  ApiErrorCode,
  FORCE_LOGOUT_CODES,
  TOKEN_REFRESH_THRESHOLD_MS,
  forgotPasswordAction as forgotPasswordRequestAction,
  getCurrentUserAction as getCurrentUserRequestAction,
  loginAccountAction as loginAccountRequestAction,
  logoutAccountAction as logoutAccountRequestAction,
  refreshSessionAction as refreshSessionRequestAction,
  registerAccountAction as registerAccountRequestAction,
  resendVerificationEmailAction as resendVerificationEmailRequestAction,
  resetPasswordAction as resetPasswordRequestAction,
  setCurrentToken,
  updateCurrentUserAction as updateCurrentUserRequestAction,
  uploadImageAction as uploadImageRequestAction,
  verifyEmailAction as verifyEmailRequestAction,
} from '@/services'
import { getTokenRemainingMs } from '@/utils/jwt'

import type {
  AuthUser,
  LoginAccountRequest,
  RegisterAccountRequest,
  ResetPasswordRequest,
} from '@/services'

export interface AccountProfile {
  userId: string
  nickname: string
  username: string
  bio: string
  email: string
  avatarUrl: string
  emailVerified: boolean
  registeredAt: string
}

export interface AccountProfileUpdate {
  nickname: string
  bio: string
  avatarUrl: string
  avatarFile?: File
}

export interface AuthenticationRefreshDetail {
  accessToken: string
  user: AuthUser
}

interface PersistedAuthentication {
  accessToken: string
  user: AuthUser
}

const AUTHENTICATION_STORAGE_KEY = 'blog_auth_session'

const initialAccountProfile: AccountProfile = {
  userId: '',
  nickname: '',
  username: '',
  bio: '',
  email: '',
  avatarUrl: '',
  emailVerified: false,
  registeredAt: '',
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') {
    return false
  }

  const user = value as Record<string, unknown>
  const stringFields = [
    '_id',
    'username',
    'email',
    'nickname',
    'avatar',
    'bio',
    'createdAt',
    'updatedAt',
  ]
  const numberFields = [
    'followersCount',
    'followingCount',
    'postsCount',
    'totalLikes',
  ]

  return (
    stringFields.every((field) => typeof user[field] === 'string') &&
    numberFields.every((field) => typeof user[field] === 'number') &&
    typeof user.emailVerified === 'boolean'
  )
}

function readPersistedAuthentication(): PersistedAuthentication | null {
  try {
    const storedSession = localStorage.getItem(AUTHENTICATION_STORAGE_KEY)

    if (!storedSession) {
      return null
    }

    const parsedSession: unknown = JSON.parse(storedSession)

    if (!parsedSession || typeof parsedSession !== 'object') {
      localStorage.removeItem(AUTHENTICATION_STORAGE_KEY)
      return null
    }

    const session = parsedSession as Record<string, unknown>

    if (
      typeof session.accessToken !== 'string' ||
      !session.accessToken ||
      !isAuthUser(session.user)
    ) {
      localStorage.removeItem(AUTHENTICATION_STORAGE_KEY)
      return null
    }

    return {
      accessToken: session.accessToken,
      user: session.user,
    }
  } catch {
    return null
  }
}

function persistAuthentication(session: PersistedAuthentication): void {
  try {
    localStorage.setItem(AUTHENTICATION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // 浏览器禁用存储时仍保留当前页内的登录状态。
  }
}

function removePersistedAuthentication(): void {
  try {
    localStorage.removeItem(AUTHENTICATION_STORAGE_KEY)
  } catch {
    // 存储不可用时无需阻断登出流程。
  }
}

function mapUserToProfile(user: AuthUser): AccountProfile {
  return {
    userId: user._id,
    nickname: user.nickname || user.username,
    username: user.username,
    bio: user.bio,
    email: user.email,
    avatarUrl: user.avatar,
    emailVerified: user.emailVerified,
    registeredAt: user.createdAt,
  }
}

function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback
  }

  if (error.details?.length) {
    return error.details.join('；')
  }

  switch (error.code) {
    case ApiErrorCode.INVALID_CREDENTIALS:
      return '邮箱或密码错误。'
    case ApiErrorCode.EMAIL_ALREADY_EXISTS:
      return '该邮箱已经注册。'
    case ApiErrorCode.USERNAME_ALREADY_EXISTS:
      return '该用户名已经被使用。'
    case ApiErrorCode.PASSWORD_WEAK:
      return '密码强度不足，请至少包含字母、数字、特殊字符中的两类。'
    case ApiErrorCode.EMAIL_NOT_VERIFIED:
      return '邮箱尚未验证，请先完成邮箱激活。'
    case ApiErrorCode.ACCOUNT_LOCKED:
      return '账户已锁定，请在 15 分钟后重试。'
    case ApiErrorCode.INVALID_TOKEN:
      return '链接无效或已经过期，请重新申请。'
    case ApiErrorCode.RATE_LIMIT_EXCEEDED:
      return '操作过于频繁，请稍后重试。'
    case 'NETWORK_ERROR':
      return '网络连接失败，请检查网络后重试。'
    default:
      return error.message || fallback
  }
}

export const useAccountStore = defineStore('account', () => {
  const profile = ref<AccountProfile>({ ...initialAccountProfile })
  const accessToken = ref<string | null>(null)
  const authUser = ref<AuthUser | null>(null)
  const isAuthLoading = ref(false)
  const authError = ref<string | null>(null)
  const isAuthInitialized = ref(false)
  const isProfileLoading = ref(false)
  const isProfileSaving = ref(false)
  const profileError = ref<string | null>(null)
  const avatarUploadProgress = ref<number | null>(null)

  const isAuthenticated = computed(
    () => Boolean(accessToken.value && authUser.value),
  )

  function setAuthenticationAction(token: string, user: AuthUser): void {
    setCurrentToken(token)
    accessToken.value = token
    setCurrentUserAction(user)
  }

  function setCurrentUserAction(user: AuthUser): void {
    authUser.value = user
    profile.value = mapUserToProfile(user)

    if (accessToken.value) {
      persistAuthentication({ accessToken: accessToken.value, user })
    }
  }

  function clearAuthenticationAction(): void {
    setCurrentToken(null)
    accessToken.value = null
    authUser.value = null
    profile.value = { ...initialAccountProfile }
    profileError.value = null
    avatarUploadProgress.value = null
    removePersistedAuthentication()
  }

  function restoreAuthenticationAction(): boolean {
    const storedSession = readPersistedAuthentication()

    if (!storedSession) {
      return false
    }

    setAuthenticationAction(storedSession.accessToken, storedSession.user)
    return true
  }

  function clearAuthErrorAction(): void {
    authError.value = null
  }

  function clearProfileErrorAction(): void {
    profileError.value = null
  }

  async function fetchAccountProfileAction(): Promise<AuthUser> {
    isProfileLoading.value = true
    clearProfileErrorAction()

    try {
      const response = await getCurrentUserRequestAction()
      setCurrentUserAction(response.data)
      return response.data
    } catch (error: unknown) {
      profileError.value = getAuthErrorMessage(
        error,
        '个人资料加载失败，请稍后重试。',
      )
      throw error
    } finally {
      isProfileLoading.value = false
    }
  }

  async function saveAccountProfileAction(
    nextProfile: AccountProfileUpdate,
  ): Promise<AuthUser> {
    isProfileSaving.value = true
    avatarUploadProgress.value = null
    clearProfileErrorAction()

    try {
      let avatar = nextProfile.avatarUrl.trim()

      if (nextProfile.avatarFile) {
        avatarUploadProgress.value = 0
        const uploadResponse = await uploadImageRequestAction(
          nextProfile.avatarFile,
          {
            type: 'avatar',
            onProgress: (percent) => {
              avatarUploadProgress.value = percent
            },
          },
        )
        avatar = uploadResponse.data.url
      }

      const response = await updateCurrentUserRequestAction({
        nickname: nextProfile.nickname.trim(),
        bio: nextProfile.bio.trim(),
        avatar,
      })
      setCurrentUserAction(response.data)
      return response.data
    } catch (error: unknown) {
      profileError.value = getAuthErrorMessage(
        error,
        '个人资料保存失败，请稍后重试。',
      )
      throw error
    } finally {
      isProfileSaving.value = false
      avatarUploadProgress.value = null
    }
  }

  async function registerAccountAction(
    payload: RegisterAccountRequest,
  ): Promise<AuthUser> {
    isAuthLoading.value = true
    clearAuthErrorAction()

    try {
      const response = await registerAccountRequestAction(payload)
      return response.data.user
    } catch (error: unknown) {
      authError.value = getAuthErrorMessage(error, '注册失败，请稍后重试。')
      throw error
    } finally {
      isAuthLoading.value = false
    }
  }

  async function loginAccountAction(
    payload: LoginAccountRequest,
  ): Promise<AuthUser> {
    isAuthLoading.value = true
    clearAuthErrorAction()

    try {
      const response = await loginAccountRequestAction(payload)
      setAuthenticationAction(response.data.accessToken, response.data.user)
      return response.data.user
    } catch (error: unknown) {
      authError.value = getAuthErrorMessage(error, '登录失败，请稍后重试。')
      throw error
    } finally {
      isAuthLoading.value = false
    }
  }

  async function refreshSessionAction(): Promise<void> {
    const response = await refreshSessionRequestAction()
    setAuthenticationAction(response.data.accessToken, response.data.user)
  }

  async function syncPersistedProfileWithBackendAction(): Promise<void> {
    if (!accessToken.value || !authUser.value) {
      return
    }
    const localUser = authUser.value
    try {
      const response = await getCurrentUserRequestAction()
      const serverUser = response.data
      const hasCustomLocalAvatar =
        Boolean(localUser.avatar) && localUser.avatar !== serverUser.avatar
      const hasCustomLocalNickname =
        Boolean(localUser.nickname) &&
        localUser.nickname !== serverUser.nickname

      if (hasCustomLocalAvatar || hasCustomLocalNickname) {
        const updated = await updateCurrentUserRequestAction({
          nickname: localUser.nickname || serverUser.nickname,
          bio: localUser.bio || serverUser.bio,
          avatar: localUser.avatar || serverUser.avatar,
        })
        setCurrentUserAction(updated.data)
      } else {
        setCurrentUserAction(serverUser)
      }
    } catch {
      // Ignore background profile sync errors during startup
    }
  }

  async function initializeAuthenticationAction(): Promise<void> {
    if (isAuthInitialized.value) {
      return
    }

    const hasPersistedAuthentication = restoreAuthenticationAction()
    if (!hasPersistedAuthentication) {
      isAuthInitialized.value = true
      return
    }

    const tokenRemainingMs = accessToken.value
      ? getTokenRemainingMs(accessToken.value)
      : 0

    if (tokenRemainingMs >= TOKEN_REFRESH_THRESHOLD_MS) {
      isAuthInitialized.value = true
      void syncPersistedProfileWithBackendAction()
      return
    }

    try {
      await refreshSessionAction()
      void syncPersistedProfileWithBackendAction()
    } catch (error: unknown) {
      const shouldForceLogout =
        error instanceof ApiError && FORCE_LOGOUT_CODES.has(error.code)

      if (shouldForceLogout) {
        clearAuthenticationAction()
      } else {
        authError.value = getAuthErrorMessage(
          error,
          '登录状态刷新失败，请稍后重试。',
        )
      }
    } finally {
      isAuthInitialized.value = true
    }
  }

  async function logoutAccountAction(): Promise<void> {
    isAuthLoading.value = true
    clearAuthErrorAction()

    try {
      if (accessToken.value) {
        await logoutAccountRequestAction()
      }
    } finally {
      clearAuthenticationAction()
      isAuthLoading.value = false
    }
  }

  async function resendVerificationEmailAction(email: string): Promise<void> {
    isAuthLoading.value = true
    clearAuthErrorAction()

    try {
      await resendVerificationEmailRequestAction({ email })
    } catch (error: unknown) {
      authError.value = getAuthErrorMessage(
        error,
        '验证邮件发送失败，请稍后重试。',
      )
      throw error
    } finally {
      isAuthLoading.value = false
    }
  }

  async function verifyEmailAction(token: string): Promise<AuthUser> {
    const response = await verifyEmailRequestAction(token)
    return response.data.user
  }

  async function forgotPasswordAction(email: string): Promise<void> {
    isAuthLoading.value = true
    clearAuthErrorAction()

    try {
      await forgotPasswordRequestAction({ email })
    } catch (error: unknown) {
      authError.value = getAuthErrorMessage(
        error,
        '重置邮件发送失败，请稍后重试。',
      )
      throw error
    } finally {
      isAuthLoading.value = false
    }
  }

  async function resetPasswordAction(
    payload: ResetPasswordRequest,
  ): Promise<void> {
    isAuthLoading.value = true
    clearAuthErrorAction()

    try {
      await resetPasswordRequestAction(payload)
    } catch (error: unknown) {
      authError.value = getAuthErrorMessage(
        error,
        '密码重置失败，请稍后重试。',
      )
      throw error
    } finally {
      isAuthLoading.value = false
    }
  }

  return {
    profile,
    accessToken,
    authUser,
    isAuthLoading,
    authError,
    isAuthInitialized,
    isProfileLoading,
    isProfileSaving,
    profileError,
    avatarUploadProgress,
    isAuthenticated,
    setAuthenticationAction,
    setCurrentUserAction,
    clearAuthenticationAction,
    clearAuthErrorAction,
    clearProfileErrorAction,
    fetchAccountProfileAction,
    saveAccountProfileAction,
    registerAccountAction,
    loginAccountAction,
    refreshSessionAction,
    initializeAuthenticationAction,
    logoutAccountAction,
    resendVerificationEmailAction,
    verifyEmailAction,
    forgotPasswordAction,
    resetPasswordAction,
  }
})
