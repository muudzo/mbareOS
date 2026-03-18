import 'dotenv/config'
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import { parseWebhook } from './360dialog.js'
import { getSession, setSession, newSession } from './session.js'
import {
  handleWelcome,
  handleRegistering,
  handleOrderStart,
  handleCategorySelected,
  handleProductSelected,
  handleCartReview,
  handlePlaceOrder,
  handleTrackOrder,
  handleAccount,
} from './handlers.js'

const app = Fastify({ logger: { level: 'info' } })
await app.register(helmet)

// ─── Webhook verification (360dialog GET challenge) ──────────────────────────
app.get<{ Querystring: { 'hub.verify_token'?: string; 'hub.challenge'?: string } }>(
  '/whatsapp',
  async (req, reply) => {
    const token = req.query['hub.verify_token']
    const challenge = req.query['hub.challenge']
    if (token === process.env['WABA_VERIFY_TOKEN']) {
      return reply.send(challenge)
    }
    return reply.status(403).send('Forbidden')
  }
)

// ─── Incoming message webhook ─────────────────────────────────────────────────
app.post('/whatsapp', async (req, reply) => {
  // Always respond 200 immediately to 360dialog (avoid timeout + retries)
  reply.status(200).send({ status: 'ok' })

  const message = parseWebhook(req.body)
  if (!message) return

  const { from, type, text, buttonReplyId, listReplyId, listReplyTitle } = message

  // Get or create session
  let session = await getSession(from) ?? newSession(from)
  session = { ...session, lastMessageAt: new Date().toISOString() }

  // Normalize input: text message OR button/list reply
  const rawInput = text ?? buttonReplyId ?? listReplyId ?? ''

  // ─── Global commands (work in any state) ─────────────────────────────────
  if (['hi', 'hello', 'start', 'menu', 'hie'].includes(rawInput.toLowerCase())) {
    session = await handleWelcome(session)
    await setSession(from, session)
    return
  }

  if (['track', 'status'].includes(rawInput.toLowerCase())) {
    session = await handleTrackOrder(session)
    await setSession(from, session)
    return
  }

  if (['account', 'balance', 'credit'].includes(rawInput.toLowerCase())) {
    session = await handleAccount(session)
    await setSession(from, session)
    return
  }

  // ─── State-based routing ──────────────────────────────────────────────────
  switch (session.state) {
    case 'IDLE': {
      if (rawInput === 'order' || rawInput === 'order goods') {
        session = await handleOrderStart(session)
      } else {
        session = await handleWelcome(session)
      }
      break
    }

    case 'REGISTERING': {
      if (rawInput === 'register') {
        // Start registration
        session = await handleRegistering({ ...session, registrationData: {} }, '')
      } else if (session.registrationData) {
        session = await handleRegistering(session, text ?? '')
      }
      break
    }

    case 'ORDERING_CATEGORY': {
      if (rawInput.startsWith('cat:')) {
        const slug = rawInput.replace('cat:', '')
        session = await handleCategorySelected(session, slug)
      } else if (rawInput === 'cart') {
        session = await handleCartReview(session)
      }
      break
    }

    case 'ORDERING_PRODUCTS': {
      if (rawInput.startsWith('product:')) {
        const [, productId, priceStr, ...nameParts] = rawInput.split(':')
        const priceUsd = parseFloat(priceStr ?? '0')
        const productName = listReplyTitle ?? 'Product'
        if (productId) {
          session = await handleProductSelected(session, productId, priceUsd, productName)
        }
      } else if (/^\d+$/.test(rawInput)) {
        // Trader entered a quantity
        const qty = parseInt(rawInput, 10)
        const pendingItem = session.cart.find((i) => i.qty === 0)
        if (pendingItem && qty > 0 && qty <= 99) {
          const updatedCart = session.cart.map((i) =>
            i.qty === 0 && i.productId === pendingItem.productId ? { ...i, qty } : i
          )
          session = { ...session, cart: updatedCart }
          // Show updated cart with option to add more or checkout
          const total = updatedCart.filter((i) => i.qty > 0).reduce((s, i) => s + i.qty * i.priceUsd, 0)
          const { sendButtons: sb } = await import('./360dialog.js')
          await sb(
            from,
            `Added ${qty}x ${pendingItem.name} to basket.\n\nBasket total: $${total.toFixed(2)}\n\nWhat next?`,
            [
              { id: 'cart_review', title: 'Checkout' },
              { id: 'order', title: 'Add more items' },
            ]
          )
        }
      } else if (rawInput === 'cart_review' || rawInput === 'checkout') {
        session = await handleCartReview(session)
      } else if (rawInput === 'order') {
        session = await handleOrderStart(session)
      }
      break
    }

    case 'ORDERING_CART': {
      if (rawInput.startsWith('pay:')) {
        const method = rawInput.replace('pay:', '')
        session = await handlePlaceOrder(session, method)
      }
      break
    }

    case 'AWAITING_ECOCASH': {
      if (['yes', 'done', '1', 'approved'].includes(rawInput.toLowerCase())) {
        const orderId = session.pendingOrderId
        if (orderId) {
          try {
            const res = await fetch(
              `${process.env['API_BASE_URL'] ?? 'http://localhost:3000'}/api/v1/payments/${orderId}/status`
            )
            const json = (await res.json()) as { data: { status: string } }
            const { sendButtons: sb, sendText: st } = await import('./360dialog.js')
            if (json.data.status === 'CONFIRMED') {
              const shortId = orderId.slice(-6).toUpperCase()
              await sb(from, `Payment received! Order #MOS-${shortId} confirmed.\n\nDelivery: today 2-4pm`, [
                { id: 'track', title: 'Track order' },
                { id: 'order', title: 'Order again' },
              ])
              const { pendingOrderId: _removed, ...rest } = session
              session = { ...rest, state: 'IDLE' }
            } else {
              await st(from, `Payment not confirmed yet. Please approve the EcoCash request on your phone, then reply *YES* again.`)
            }
          } catch {
            const { sendText: st } = await import('./360dialog.js')
            await st(from, `Could not check payment. Call 0771 000 000 for help.`)
          }
        }
      }
      break
    }

    case 'TRACKING':
      session = await handleTrackOrder(session)
      break

    case 'ACCOUNT':
      session = await handleAccount(session)
      break

    default:
      session = await handleWelcome(session)
  }

  await setSession(from, session)
})

// Health check
app.get('/health', async () => ({ status: 'ok', service: 'whatsapp-bot' }))

const port = Number(process.env['WHATSAPP_PORT'] ?? 3002)
try {
  await app.listen({ port, host: '0.0.0.0' })
  app.log.info(`WhatsApp bot running on port ${port}`)
  app.log.info(`Webhook URL: http://localhost:${port}/whatsapp`)
} catch (err) {
  app.log.error(err)
  process.exit(1)
}
