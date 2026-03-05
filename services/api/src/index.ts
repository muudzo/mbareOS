import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import compress from '@fastify/compress'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import { prisma } from '@mbareos/database'
import { Redis } from '@upstash/redis'

import { traderRoutes } from './modules/trader/routes.js'
import { orderRoutes } from './modules/order/routes.js'
import { productRoutes } from './modules/product/routes.js'
import { paymentRoutes } from './modules/payment/routes.js'

const app = Fastify({
  logger: {
    level: process.env['NODE_ENV'] === 'production' ? 'warn' : 'info',
    transport:
      process.env['NODE_ENV'] !== 'production'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
  },
})

// ─── Plugins ──────────────────────────────────
await app.register(helmet)
await app.register(cors, {
  origin: process.env['NODE_ENV'] === 'production'
    ? ['https://ops.mbareos.co.zw', 'https://data.mbareos.co.zw']
    : true,
})
await app.register(compress)
await app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
  errorResponseBuilder: () => ({
    success: false,
    error: 'Too many requests. Please wait a moment.',
  }),
})

// ─── Health Check ─────────────────────────────
app.get('/health', async () => {
  let dbStatus = 'ok'
  let redisStatus = 'ok'

  try {
    await prisma.$queryRaw`SELECT 1`
  } catch {
    dbStatus = 'error'
  }

  try {
    const redis = new Redis({
      url: process.env['UPSTASH_REDIS_REST_URL']!,
      token: process.env['UPSTASH_REDIS_REST_TOKEN']!,
    })
    await redis.ping()
  } catch {
    redisStatus = 'error'
  }

  return {
    status: dbStatus === 'ok' && redisStatus === 'ok' ? 'ok' : 'degraded',
    db: dbStatus,
    redis: redisStatus,
    timestamp: new Date().toISOString(),
  }
})

// ─── Routes ───────────────────────────────────
await app.register(traderRoutes, { prefix: '/api/v1/traders' })
await app.register(orderRoutes, { prefix: '/api/v1/orders' })
await app.register(productRoutes, { prefix: '/api/v1/products' })
await app.register(paymentRoutes, { prefix: '/api/v1/payments' })

// ─── Start ────────────────────────────────────
const port = Number(process.env['API_PORT'] ?? 3000)
const host = '0.0.0.0'

try {
  await app.listen({ port, host })
  console.log(`API running on http://localhost:${port}`)
} catch (err) {
  app.log.error(err)
  process.exit(1)
}
