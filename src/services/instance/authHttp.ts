import axios from 'axios'

/**
 * 认证专用实例，仅用于刷新令牌等不应经过主实例拦截器的请求。
 *
 * 单独创建实例可避免刷新请求自身收到 401 后再次触发刷新，
 * 从而形成无限循环。
 */
export const authHttp = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})
