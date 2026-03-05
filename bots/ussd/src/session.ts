import { Redis } from '@upstash/redis'
import type { UssdSession } from '@mbareos/types'

const redis = new Redis({
  url: process.env['UPSTASH_REDIS_REST_URL']!,
  token: process.env['UPSTASH_REDIS_REST_TOKEN']!,
})

const SESSION_TTL = 180 // seconds — telco drops at 3min

const key = (sessionId: string) => `ussd:session:${sessionId}`

export async function getSession(sessionId: string): Promise<UssdSession | null> {
  return redis.get<UssdSession>(key(sessionId))
}

export async function setSession(sessionId: string, session: UssdSession): Promise<void> {
  await redis.set(key(sessionId), session, { ex: SESSION_TTL })
}

export async function clearSession(sessionId: string): Promise<void> {
  await redis.del(key(sessionId))
}

export function newSession(phone: string): UssdSession {
  return {
    state: 'MAIN_MENU',
    phone,
    cart: [],
  }
}
