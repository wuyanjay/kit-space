import { Context, Next } from 'koa'
import { verifyAccessToken } from '../utils/jwt'
import { cacheSession, getSessionCache } from '../utils/redis'
import { getSessionTTLSeconds } from '../utils/auth'
import { Session } from '../models/Session'
import { User } from '../models/User'
import { Errors } from '../errors'
import { ERROR_CODES } from '../errors'

interface ActiveSessionPayload {
  userId: string
  email: string
  roles: string[]
  expiresAt: string
}

async function resolveActiveSession(
  sessionId: string,
  userId: string,
  email: string,
  roles: string[] = ['user']
): Promise<ActiveSessionPayload | null> {
  const cached = await getSessionCache(sessionId)
  if (cached) {
    if (typeof cached === 'string') {
      try {
        return JSON.parse(cached) as ActiveSessionPayload
      } catch {
        return { userId, email, roles, expiresAt: '' }
      }
    }
    return cached as ActiveSessionPayload
  }

  const dbSession = await Session.findOne({
    sessionId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  }).lean()

  if (dbSession) {
    const sessionPayload = {
      userId: String(dbSession.user || userId),
      email,
      roles,
      expiresAt: new Date(dbSession.expiresAt).toISOString(),
    }
    const ttl = getSessionTTLSeconds(new Date(dbSession.expiresAt))
    await cacheSession(sessionId, sessionPayload, ttl)
    return sessionPayload
  }

  // Fallback when embedded MongoDB restarts while a valid signed JWT is held by the client
  const anySession = await Session.findOne({ sessionId }).lean()
  if (anySession?.revokedAt) {
    return null
  }

  const user =
    (await User.findById(userId).lean()) ||
    (email ? await User.findOne({ email: email.toLowerCase() }).lean() : null)

  if (!user) {
    return null
  }

  const resolvedUserId = String(user._id)
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000)
  const sessionPayload = {
    userId: resolvedUserId,
    email: user.email,
    roles,
    expiresAt: expiresAt.toISOString(),
  }
  const ttl = getSessionTTLSeconds(expiresAt)
  await cacheSession(sessionId, sessionPayload, ttl)
  return sessionPayload
}

export async function authenticate(ctx: Context, next: Next) {
  const authHeader = ctx.get('authorization')
  if (!authHeader) throw Errors.unauthorized('缺少访问令牌', ERROR_CODES.NO_ACCESS_TOKEN)
  if (!authHeader.startsWith('Bearer '))
    throw Errors.unauthorized('访问令牌格式无效', ERROR_CODES.INVALID_ACCESS_TOKEN)

  const token = authHeader.slice(7).trim()

  try {
    const payload = verifyAccessToken(token)
    const session = await resolveActiveSession(
      payload.sessionId,
      payload.userId,
      payload.email,
      payload.roles
    )
    if (!session) throw Errors.unauthorized('会话已过期', ERROR_CODES.SESSION_EXPIRED)

    ctx.state.user = {
      id: session.userId || payload.userId,
      email: payload.email,
      roles: payload.roles,
      sessionId: payload.sessionId,
    }
    ctx.state.token = token
  } catch (error: any) {
    if (error?.isOperational) throw error
    if (error?.name === 'TokenExpiredError')
      throw Errors.unauthorized('访问令牌已过期', ERROR_CODES.ACCESS_TOKEN_EXPIRED)
    throw Errors.unauthorized('访问令牌无效', ERROR_CODES.INVALID_ACCESS_TOKEN)
  }

  await next()
}

export async function optionalAuth(ctx: Context, next: Next) {
  const authHeader = ctx.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const token = authHeader.slice(7).trim()
      const payload = verifyAccessToken(token)
      const session = await resolveActiveSession(
        payload.sessionId,
        payload.userId,
        payload.email,
        payload.roles
      )
      if (session) {
        ctx.state.user = {
          id: session.userId || payload.userId,
          email: payload.email,
          roles: payload.roles,
          sessionId: payload.sessionId,
        }
        ctx.state.token = token
      }
    } catch {
      // Keep public routes resilient to expired or malformed tokens.
    }
  }

  await next()
}
