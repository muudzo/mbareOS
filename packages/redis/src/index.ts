// Unified Redis client — works with local Redis and Upstash (standard protocol)
// Local dev:   REDIS_URL=redis://localhost:6379
// Upstash prod: REDIS_URL=rediss://default:<token>@<host>.upstash.io:6379

import { Redis } from 'ioredis'

const url = process.env['REDIS_URL'] ?? 'redis://localhost:6379'

let client: Redis | null = null

function getClient(): Redis {
  if (!client) {
    client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times: number) => Math.min(times * 100, 3000),
    })
    client.on('error', (err: Error) => {
      if (process.env['NODE_ENV'] !== 'test') {
        console.error('[Redis] Connection error:', err.message)
      }
    })
  }
  return client as Redis
}

export async function redisGet<T>(key: string): Promise<T | null> {
  const val = await getClient().get(key)
  if (!val) return null
  try { return JSON.parse(val) as T } catch { return val as unknown as T }
}

export async function redisSet(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value)
  if (ttlSeconds) {
    await getClient().set(key, serialized, 'EX', ttlSeconds)
  } else {
    await getClient().set(key, serialized)
  }
}

export async function redisDel(key: string): Promise<void> {
  await getClient().del(key)
}

export async function redisPing(): Promise<boolean> {
  try {
    const pong = await getClient().ping()
    return pong === 'PONG'
  } catch {
    return false
  }
}

export { getClient as getRedisClient }
export type { Redis } from 'ioredis'
