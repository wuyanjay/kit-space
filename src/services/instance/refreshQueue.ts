import axios, { type AxiosResponse } from 'axios'

import { authHttp } from './authHttp'
import {
  ApiError,
  FORCE_LOGOUT_CODES,
  type ApiResponse,
} from './types'
import { getCurrentToken, setCurrentToken } from './tokenState'

import type { AuthSessionResponse } from '../Auth/type'

interface ApiErrorBody {
  code?: string
  message?: string
  details?: string[]
  data?: unknown
}

interface PendingRequest {
  resolve: (token: string) => void
  reject: (error: unknown) => void
}

export interface AuthenticationRefreshDetail {
  accessToken: string
  user: AuthSessionResponse['user']
}

let isRefreshing = false
let pendingQueue: PendingRequest[] = []
let latestRefreshResponse: ApiResponse<AuthSessionResponse> | null = null

function resolveQueue(newToken: string): void {
  pendingQueue.forEach(({ resolve }) => resolve(newToken))
  pendingQueue = []
}

function rejectQueue(error: unknown): void {
  pendingQueue.forEach(({ reject }) => reject(error))
  pendingQueue = []
}

function parseRefreshErrorResponse(
  response: AxiosResponse<ApiErrorBody>,
): ApiError {
  const responseDetails = Array.isArray(response.data?.data)
    ? response.data.data.filter(
        (detail): detail is string => typeof detail === 'string',
      )
    : response.data?.details

  return new ApiError(
    response.data?.code || 'UNKNOWN_ERROR',
    response.data?.message || '刷新登录状态失败',
    response.status,
    responseDetails,
  )
}

function normalizeRefreshError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (error.response) {
      return parseRefreshErrorResponse(error.response)
    }

    return new ApiError('NETWORK_ERROR', '网络异常，请检查网络连接', 0)
  }

  return new ApiError('UNKNOWN_ERROR', '刷新登录状态失败', 0)
}

function notifyRefreshSuccess(session: AuthSessionResponse): void {
  window.dispatchEvent(
    new CustomEvent<AuthenticationRefreshDetail>('auth:token-refreshed', {
      detail: {
        accessToken: session.accessToken,
        user: session.user,
      },
    }),
  )
}

export function forceLogout(): void {
  const tokenBeforeClear = getCurrentToken()
  setCurrentToken(null)
  window.dispatchEvent(new CustomEvent('auth:force-logout'))

  if (tokenBeforeClear) {
    void authHttp
      .post(
        '/auth/logout',
        {},
        {
          headers: {
            Authorization: `Bearer ${tokenBeforeClear}`,
          },
        },
      )
      .catch(() => undefined)
  }
}

async function performRefresh(): Promise<string> {
  try {
    const response = await authHttp.post<ApiResponse<AuthSessionResponse>>(
      '/auth/refresh',
    )
    const refreshResponse = response.data
    const { accessToken } = refreshResponse.data

    latestRefreshResponse = refreshResponse
    setCurrentToken(accessToken)
    notifyRefreshSuccess(refreshResponse.data)
    resolveQueue(accessToken)

    return accessToken
  } catch (error: unknown) {
    const refreshError = normalizeRefreshError(error)
    latestRefreshResponse = null
    rejectQueue(refreshError)

    if (FORCE_LOGOUT_CODES.has(refreshError.code)) {
      forceLogout()
    }

    throw refreshError
  } finally {
    isRefreshing = false
  }
}

/**
 * 所有主动刷新与 401 兜底刷新共用此单例队列，保证并发时只请求一次。
 */
export function refresh(): Promise<string> {
  if (isRefreshing) {
    return new Promise((resolve, reject) => {
      pendingQueue.push({ resolve, reject })
    })
  }

  isRefreshing = true
  return performRefresh()
}

export async function refreshSession(): Promise<
  ApiResponse<AuthSessionResponse>
> {
  const accessToken = await refresh()

  if (latestRefreshResponse?.data.accessToken === accessToken) {
    return latestRefreshResponse
  }

  throw new ApiError('UNKNOWN_ERROR', '刷新登录状态失败', 0)
}
