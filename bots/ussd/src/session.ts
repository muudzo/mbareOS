import { redisGet, redisSet, redisDel } from '@mbareos/redis'
import type { UssdSession } from '@mbareos/types'

const SESSION_TTL = 180 // seconds — telco drops at 3min

const key = (sessionId: string) => `ussd:session:${sessionId}`

export async function getSession(sessionId: string): Promise<UssdSession | null> {
  return redisGet<UssdSession>(key(sessionId))
}

export async function setSession(sessionId: string, session: UssdSession): Promise<void> {
  await redisSet(key(sessionId), session, SESSION_TTL)
}

export async function clearSession(sessionId: string): Promise<void> {
  await redisDel(key(sessionId))
}

export function newSession(phone: string): UssdSession {
  return {
    state: 'MAIN_MENU',
    phone,
    cart: [],
  }
}
