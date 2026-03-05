import { redisGet, redisSet, redisDel } from '@mbareos/redis'
import type { WhatsAppSession } from '@mbareos/types'

const SESSION_TTL = 1800 // 30 minutes

const key = (phone: string) => `wa:session:${phone}`

export async function getSession(phone: string): Promise<WhatsAppSession | null> {
  return redisGet<WhatsAppSession>(key(phone))
}

export async function setSession(phone: string, session: WhatsAppSession): Promise<void> {
  await redisSet(key(phone), session, SESSION_TTL)
}

export async function clearSession(phone: string): Promise<void> {
  await redisDel(key(phone))
}

export function newSession(phone: string): WhatsAppSession {
  return {
    state: 'IDLE',
    phone,
    cart: [],
    lastMessageAt: new Date().toISOString(),
  }
}
