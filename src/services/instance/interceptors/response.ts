import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import NProgress from 'nprogress'
import {
  ApiError,
  ApiErrorCode,
  FORCE_LOGOUT_CODES,
  type ApiResponse,
} from '../types'
import { forceLogout, refresh } from '../refreshQueue'

interface ApiErrorBody {
  code?: string
  message?: string
  details?: string[]
  data?: unknown
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

function parseErrorResponse(response: AxiosResponse<ApiErrorBody>): ApiError {
  const responseDetails = Array.isArray(response.data?.data)
    ? response.data.data.filter(
        (detail): detail is string => typeof detail === 'string',
      )
    : response.data?.details

  return new ApiError(
    response.data?.code || 'UNKNOWN_ERROR',
    response.data?.message || '请求失败',
    response.status,
    responseDetails,
  )
}

export function setupResponseInterceptor(instance: AxiosInstance): void {
  instance.interceptors.response.use(
    (response: AxiosResponse<ApiResponse<unknown>>) => {
      NProgress.done()
      return response.data as unknown as AxiosResponse
    },
    async (error: unknown) => {
      NProgress.done()

      if (error instanceof ApiError) {
        return Promise.reject(error)
      }

      if (!axios.isAxiosError<ApiErrorBody>(error) || !error.response) {
        return Promise.reject(
          new ApiError('NETWORK_ERROR', '网络异常，请检查网络连接', 0),
        )
      }

      const response = error.response
      const config = error.config as RetryableRequestConfig | undefined
      const apiError = parseErrorResponse(response)

      if (response.status !== 401) {
        return Promise.reject(apiError)
      }

      if (FORCE_LOGOUT_CODES.has(apiError.code)) {
        forceLogout()
        return Promise.reject(apiError)
      }

      if (
        apiError.code !== ApiErrorCode.ACCESS_TOKEN_EXPIRED ||
        !config ||
        config._retry
      ) {
        return Promise.reject(apiError)
      }

      config._retry = true

      try {
        const accessToken = await refresh()
        config.headers.set('Authorization', `Bearer ${accessToken}`)

        return instance(config)
      } catch (refreshError: unknown) {
        return Promise.reject(refreshError)
      }
    },
  )
}
