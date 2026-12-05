/** 标准成功响应 */
export interface ApiResponse<T = unknown> {
  code: string
  message: string
  data: T
  meta?: PaginationMeta
}

/** 分页元信息，同时支持页码分页和游标分页 */
export interface PaginationMeta {
  total?: number
  page?: number
  limit?: number
  nextCursor?: string | null
}

export const ApiErrorCode = {
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  USERNAME_ALREADY_EXISTS: 'USERNAME_ALREADY_EXISTS',
  PASSWORD_WEAK: 'PASSWORD_WEAK',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  NO_ACCESS_TOKEN: 'NO_ACCESS_TOKEN',
  INVALID_ACCESS_TOKEN: 'INVALID_ACCESS_TOKEN',
  ACCESS_TOKEN_EXPIRED: 'ACCESS_TOKEN_EXPIRED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  REFRESH_TOKEN_REUSED: 'REFRESH_TOKEN_REUSED',
  REFRESH_TOKEN_INVALID: 'REFRESH_TOKEN_INVALID',
  INVALID_TOKEN: 'INVALID_TOKEN',
  ALREADY_FOLLOWED: 'ALREADY_FOLLOWED',
  ALREADY_LIKED: 'ALREADY_LIKED',
  ALREADY_COLLECTED: 'ALREADY_COLLECTED',
} as const

export type ApiErrorCodeType = (typeof ApiErrorCode)[keyof typeof ApiErrorCode]

/** 业务接口统一错误 */
export class ApiError extends Error {
  readonly code: ApiErrorCodeType | string
  readonly status: number
  readonly details?: string[]

  constructor(
    code: ApiErrorCodeType | string,
    message: string,
    status: number,
    details?: string[],
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

/** 收到这些错误码时，不再尝试刷新令牌并强制退出登录 */
export const FORCE_LOGOUT_CODES = new Set<string>([
  ApiErrorCode.SESSION_EXPIRED,
  ApiErrorCode.REFRESH_TOKEN_REUSED,
  ApiErrorCode.REFRESH_TOKEN_INVALID,
])

/** 可由业务层选择静默处理的错误码 */
export const SILENT_ERROR_CODES = new Set<string>([
  ApiErrorCode.ALREADY_FOLLOWED,
  ApiErrorCode.ALREADY_LIKED,
  ApiErrorCode.ALREADY_COLLECTED,
])
