import Redis from 'ioredis'
import { env } from './index'
import { logger } from '../utils/logger'

class InMemoryRedis {
  private kv = new Map<string, { value: string; expiresAt: number | null }>()
  private zsets = new Map<string, Map<string, number>>()

  private cleanupKey(key: string) {
    const item = this.kv.get(key)
    if (item && item.expiresAt !== null && Date.now() >= item.expiresAt) {
      this.kv.delete(key)
    }
  }

  async get(key: string): Promise<string | null> {
    this.cleanupKey(key)
    return this.kv.get(key)?.value ?? null
  }

  async set(
    key: string,
    value: string,
    mode?: string,
    duration?: number,
    flag?: string
  ): Promise<'OK' | null> {
    this.cleanupKey(key)
    if (flag === 'NX' && this.kv.has(key)) {
      return null
    }
    let expiresAt: number | null = null
    if (mode === 'EX' && typeof duration === 'number') {
      expiresAt = Date.now() + duration * 1000
    }
    this.kv.set(key, { value: String(value), expiresAt })
    return 'OK'
  }

  async del(...keys: string[]): Promise<number> {
    let count = 0
    for (const key of keys) {
      if (this.kv.delete(key)) count++
    }
    return count
  }

  async exists(key: string): Promise<number> {
    this.cleanupKey(key)
    return this.kv.has(key) ? 1 : 0
  }

  async incr(key: string): Promise<number> {
    this.cleanupKey(key)
    const item = this.kv.get(key)
    const next = (item ? Number(item.value) || 0 : 0) + 1
    this.kv.set(key, { value: String(next), expiresAt: item?.expiresAt ?? null })
    return next
  }

  async expire(key: string, seconds: number): Promise<number> {
    this.cleanupKey(key)
    const item = this.kv.get(key)
    if (!item) return 0
    item.expiresAt = Date.now() + seconds * 1000
    return 1
  }

  async zincrby(key: string, increment: number, member: string): Promise<string> {
    let zset = this.zsets.get(key)
    if (!zset) {
      zset = new Map()
      this.zsets.set(key, zset)
    }
    const next = (zset.get(member) ?? 0) + Number(increment)
    zset.set(member, next)
    return String(next)
  }

  async zrevrange(key: string, start: number, stop: number): Promise<string[]> {
    const zset = this.zsets.get(key)
    if (!zset) return []
    const sorted = Array.from(zset.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([member]) => member)
    const end = stop < 0 ? sorted.length + stop + 1 : stop + 1
    return sorted.slice(start, end)
  }
}

const memoryRedis = new InMemoryRedis()
let useMemoryFallback = !process.env.REDIS_HOST

const rawRedis = new Redis({
  host: env.redisHost,
  port: env.redisPort,
  password: env.redisPassword,
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  retryStrategy: () => null,
})

rawRedis.on('error', () => {
  useMemoryFallback = true
})

export const redis = new Proxy(memoryRedis as unknown as Redis, {
  get(_target, prop, receiver) {
    const client = useMemoryFallback ? memoryRedis : rawRedis
    const value = Reflect.get(client as object, prop, receiver)
    return typeof value === 'function' ? value.bind(client) : value
  },
})

let connected = false

export async function connectRedis() {
  if (connected) return

  if (!process.env.REDIS_HOST) {
    useMemoryFallback = true
    connected = true
    logger.info('Redis using built-in in-memory store')
    return
  }

  try {
    await rawRedis.connect()
    useMemoryFallback = false
    connected = true
    logger.info('Redis connected')
  } catch {
    useMemoryFallback = true
    connected = true
    logger.warn('External Redis unavailable, switched to built-in in-memory store')
  }
}
