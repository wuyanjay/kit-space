import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import NProgress from 'nprogress'

import { getTokenRemainingMs } from '@/utils/jwt'

import { refresh } from '../refreshQueue'
import { getCurrentToken, setCurrentToken } from '../tokenState'

export const TOKEN_REFRESH_THRESHOLD_MS = 60_000

/**
 * 由认证 Store 在令牌变化时调用，使请求层无需直接依赖 Pinia。
 */
export { setCurrentToken }

export function setupRequestInterceptor(instance: AxiosInstance): void {
  instance.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      NProgress.start()

      const currentToken = getCurrentToken()

      if (currentToken) {
        const token =
          getTokenRemainingMs(currentToken) < TOKEN_REFRESH_THRESHOLD_MS
            ? await refresh()
            : currentToken

        config.headers.set('Authorization', `Bearer ${token}`)
      }

      if (config.data instanceof FormData) {
        config.headers.delete('Content-Type')
      }

      return config
    },
    (error: unknown) => {
      NProgress.done()
      return Promise.reject(error)
    },
  )
}
