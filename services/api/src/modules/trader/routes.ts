import type { FastifyInstance } from 'fastify'
import { prisma } from '@mbareos/database'
import { z } from 'zod'

const registerSchema = z.object({
  phone: z.string().regex(/^\+2637[0-9]{8}$/, 'Phone must be in format +2637XXXXXXXX'),
  name: z.string().min(2).max(100),
  businessName: z.string().min(2).max(150),
  marketZoneId: z.string(),
  stallNumber: z.string().optional(),
})

export async function traderRoutes(app: FastifyInstance) {
  // GET /api/v1/traders/:phone — look up trader by phone (used by bots)
  app.get<{ Params: { phone: string } }>('/:phone', async (req, reply) => {
    const phone = decodeURIComponent(req.params.phone)

    const trader = await prisma.trader.findUnique({
      where: { phone },
      select: {
        id: true,
        phone: true,
        name: true,
        businessName: true,
        marketZoneId: true,
        stallNumber: true,
        kycStatus: true,
        status: true,
        creditLimitUsd: true,
        creditUsedUsd: true,
        floatBalanceUsd: true,
        creditScore: true,
        insuranceActive: true,
        ordersCount: true,
        lastOrderAt: true,
        marketZone: { select: { name: true, hubId: true } },
      },
    })

    if (!trader) {
      return reply.status(404).send({ success: false, error: 'Trader not found' })
    }

    return { success: true, data: trader }
  })

  // POST /api/v1/traders/register — register new trader
  app.post('/register', async (req, reply) => {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: parsed.error.issues.map((i) => i.message).join(', '),
      })
    }

    const { phone, name, businessName, marketZoneId, stallNumber } = parsed.data

    const existing = await prisma.trader.findUnique({ where: { phone } })
    if (existing) {
      return { success: true, data: existing, message: 'Already registered' }
    }

    const zone = await prisma.marketZone.findUnique({ where: { id: marketZoneId } })
    if (!zone) {
      return reply.status(400).send({ success: false, error: 'Invalid market zone' })
    }

    const trader = await prisma.trader.create({
      data: { phone, name, businessName, marketZoneId, stallNumber },
    })

    return reply.status(201).send({ success: true, data: trader })
  })

  // GET /api/v1/traders/:phone/account — account summary for bot
  app.get<{ Params: { phone: string } }>('/:phone/account', async (req, reply) => {
    const phone = decodeURIComponent(req.params.phone)

    const trader = await prisma.trader.findUnique({
      where: { phone },
      select: {
        name: true,
        creditLimitUsd: true,
        creditUsedUsd: true,
        floatBalanceUsd: true,
        insuranceActive: true,
        ordersCount: true,
        lastOrderAt: true,
      },
    })

    if (!trader) {
      return reply.status(404).send({ success: false, error: 'Trader not found' })
    }

    return {
      success: true,
      data: {
        ...trader,
        creditAvailableUsd: trader.creditLimitUsd - trader.creditUsedUsd,
      },
    }
  })
}
