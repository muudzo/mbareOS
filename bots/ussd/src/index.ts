import 'dotenv/config'
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import { getSession, setSession, clearSession, newSession } from './session.js'
import { route } from './router.js'
import type { AtUssdPayload } from '@mbareos/types'

const app = Fastify({
  logger: {
    level: process.env['NODE_ENV'] === 'production' ? 'warn' : 'info',
  },
})

await app.register(helmet)

// Africa's Talking sends POST with form-encoded body
app.addContentTypeParser(
  'application/x-www-form-urlencoded',
  { parseAs: 'string' },
  (_req, body, done) => {
    try {
      const params = new URLSearchParams(body as string)
      const result: Record<string, string> = {}
      params.forEach((v, k) => { result[k] = v })
      done(null, result)
    } catch (err) {
      done(err as Error)
    }
  }
)

// ─── USSD Webhook ─────────────────────────────
// Africa's Talking POSTs here on every USSD interaction
app.post('/ussd', async (req, reply) => {
  const payload = req.body as AtUssdPayload

  const { sessionId, phoneNumber, text } = payload

  // Africa's Talking sends the FULL chain: "1*2*3"
  // We only need the LAST input
  const inputs = (text ?? '').split('*')
  const lastInput = inputs[inputs.length - 1] ?? ''

  // First request: text is empty string
  const isFirstRequest = text === '' || text === undefined

  // Get or create session
  let session = await getSession(sessionId)

  if (!session || isFirstRequest) {
    session = newSession(phoneNumber)
  }

  // Route to correct handler
  let result
  try {
    result = await route(session, lastInput)
  } catch (err) {
    req.log.error('USSD routing error:', err)
    return reply
      .header('Content-Type', 'text/plain')
      .send('END Something went wrong. Please try again.')
  }

  // Persist updated session (unless it's an END response)
  if (result.text.startsWith('CON')) {
    await setSession(sessionId, result.session)
  } else {
    await clearSession(sessionId)
  }

  // Africa's Talking expects plain text response
  return reply.header('Content-Type', 'text/plain').send(result.text)
})

// Health check
app.get('/health', async () => ({ status: 'ok', service: 'ussd-bot' }))

const port = Number(process.env['USSD_PORT'] ?? 3001)
try {
  await app.listen({ port, host: '0.0.0.0' })
  app.log.info(`USSD bot running on port ${port}`)
  app.log.info(`Webhook URL: http://localhost:${port}/ussd`)
  app.log.info(`Test with Africa's Talking simulator: https://simulator.africastalking.com`)
} catch (err) {
  app.log.error(err)
  process.exit(1)
}
