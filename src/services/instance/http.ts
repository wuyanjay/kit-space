import axios from 'axios'
import { setupRequestInterceptor } from './interceptors/request'
import { setupResponseInterceptor } from './interceptors/response'

/**
 * 主业务请求实例。
 *
 * withCredentials 用于自动携带由服务端设置的 Cookie，例如 refreshToken。
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

setupRequestInterceptor(http)
setupResponseInterceptor(http)

export default http
