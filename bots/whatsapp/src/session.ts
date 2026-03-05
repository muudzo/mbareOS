import { Redis } from '@upstash/redis'
import type { WhatsAppSession } from '@mbareos/types'

const redis = new Redis({
  url: process.env['UPSTASH_REDIS_REST_URL']!,
  token: process.env['UPSTASH_REDIS_REST_TOKEN']!,
})

const SESSION_TTL = 1800 // 30 minutes

const key = (phone: string) => `wa:session:${phone}`

export async function getSession(phone: string): Promise<WhatsAppSession | null> {
  return redis.get<WhatsAppSession>(key(phone))
}

export async function setSession(phone: string, session: WhatsAppSession): Promise<void> {
  await redis.set(key(phone), session, { ex: SESSION_TTL })
}

export async function clearSession(phone: string): Promise<void> {
  await redis.del(key(phone))
}

export function newSession(phone: string): WhatsAppSession {
  return {
    state: 'IDLE',
    phone,
    cart: [],
    lastMessageAt: new Date().toISOString(),
  }
}
