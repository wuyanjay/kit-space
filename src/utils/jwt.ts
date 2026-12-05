interface JwtPayload {
  exp?: unknown
}

/**
 * 解析 JWT payload 中的过期时间。
 *
 * JWT 使用 Base64URL 编码，浏览器 atob 只接受标准 Base64，
 * 因此需要先替换字符并补齐 padding。
 */
export function parseJwtExp(token: string): number | null {
  const payload = token.split('.')[1]

  if (!payload) {
    return null
  }

  try {
    const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/')
    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      '=',
    )
    const parsedPayload: unknown = JSON.parse(atob(paddedPayload))

    if (!parsedPayload || typeof parsedPayload !== 'object') {
      return null
    }

    const { exp } = parsedPayload as JwtPayload

    return typeof exp === 'number' && Number.isFinite(exp) ? exp : null
  } catch {
    return null
  }
}

export function getTokenRemainingMs(token: string): number {
  if (!token) {
    return 0
  }

  const expiresAt = parseJwtExp(token)
  return expiresAt === null ? 0 : expiresAt * 1000 - Date.now()
}
