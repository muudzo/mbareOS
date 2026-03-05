import type { FastifyInstance } from 'fastify'
import { prisma } from '@mbareos/database'
import { z } from 'zod'

const createOrderSchema = z.object({
  traderId: z.string(),
  hubId: z.string(),
  items: z.array(
    z.object({
      productId: z.string(),
      qty: z.number().int().min(1),
    })
  ).min(1),
  paymentMethod: z.enum(['ECOCASH', 'CASH', 'CREDIT', 'ONEMONEY', 'CARD']),
  notes: z.string().optional(),
})

export async function orderRoutes(app: FastifyInstance) {
  // POST /api/v1/orders — create order from bot
  app.post('/', async (req, reply) => {
    const parsed = createOrderSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: parsed.error.issues.map((i) => i.message).join(', '),
      })
    }

    const { traderId, hubId, items, paymentMethod, notes } = parsed.data

    // Validate trader exists and is active
    const trader = await prisma.trader.findUnique({ where: { id: traderId } })
    if (!trader || trader.status !== 'ACTIVE') {
      return reply.status(400).send({ success: false, error: 'Trader not found or inactive' })
    }

    // Fetch prices and validate stock
    const productIds = items.map((i) => i.productId)
    const inventory = await prisma.hubInventory.findMany({
      where: { hubId, productId: { in: productIds } },
      include: { product: { select: { name: true } } },
    })

    const inventoryMap = new Map(inventory.map((inv) => [inv.productId, inv]))

    let totalUsd = 0
    const orderItems: Array<{
      productId: string
      qty: number
      unitPriceUsd: number
      subtotalUsd: number
    }> = []

    for (const item of items) {
      const inv = inventoryMap.get(item.productId)
      if (!inv) {
        return reply.status(400).send({
          success: false,
          error: `Product ${item.productId} not available at this hub`,
        })
      }
      if (inv.qtyAvailable < item.qty) {
        return reply.status(400).send({
          success: false,
          error: `Insufficient stock for ${inv.product.name}. Available: ${inv.qtyAvailable}`,
        })
      }
      const subtotal = inv.retailPriceUsd * item.qty
      totalUsd += subtotal
      orderItems.push({
        productId: item.productId,
        qty: item.qty,
        unitPriceUsd: inv.retailPriceUsd,
        subtotalUsd: subtotal,
      })
    }

    // Check credit if paying on credit
    const DELIVERY_FEE = 2.00
    if (paymentMethod === 'CREDIT') {
      const available = trader.creditLimitUsd - trader.creditUsedUsd
      if (available < totalUsd + DELIVERY_FEE) {
        return reply.status(400).send({
          success: false,
          error: `Insufficient credit. Available: $${available.toFixed(2)}, Required: $${(totalUsd + DELIVERY_FEE).toFixed(2)}`,
        })
      }
    }

    // Create order + reserve inventory in transaction
    const order = await prisma.$transaction(async (tx) => {
      // Reserve inventory
      for (const item of orderItems) {
        await tx.hubInventory.update({
          where: { hubId_productId: { hubId, productId: item.productId } },
          data: {
            qtyAvailable: { decrement: item.qty },
            qtyReserved: { increment: item.qty },
          },
        })
      }

      // Create order
      const newOrder = await tx.order.create({
        data: {
          traderId,
          hubId,
          status: 'CONFIRMED',
          totalUsd,
          deliveryFeeUsd: DELIVERY_FEE,
          paymentMethod,
          paymentStatus: paymentMethod === 'ECOCASH' ? 'PENDING' : 'PENDING',
          creditUsedUsd: paymentMethod === 'CREDIT' ? totalUsd + DELIVERY_FEE : 0,
          confirmedAt: new Date(),
          notes,
          items: { create: orderItems },
        },
        include: {
          items: { include: { product: { select: { name: true, sku: true } } } },
        },
      })

      // Update trader stats
      await tx.trader.update({
        where: { id: traderId },
        data: {
          ordersCount: { increment: 1 },
          totalGmvUsd: { increment: totalUsd },
          lastOrderAt: new Date(),
          ...(paymentMethod === 'CREDIT'
            ? { creditUsedUsd: { increment: totalUsd + DELIVERY_FEE } }
            : {}),
        },
      })

      return newOrder
    })

    return reply.status(201).send({ success: true, data: order })
  })

  // GET /api/v1/orders/:id — order status (used by bots for tracking)
  app.get<{ Params: { id: string } }>('/:id', async (req, reply) => {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: { include: { product: { select: { name: true } } } },
        ngoroOperator: { select: { name: true, phone: true } },
      },
    })

    if (!order) {
      return reply.status(404).send({ success: false, error: 'Order not found' })
    }

    return { success: true, data: order }
  })

  // GET /api/v1/orders?traderId=xxx — trader's order history
  app.get<{ Querystring: { traderId?: string; status?: string; limit?: string } }>(
    '/',
    async (req, reply) => {
      const { traderId, status, limit } = req.query

      if (!traderId) {
        return reply.status(400).send({ success: false, error: 'traderId is required' })
      }

      const orders = await prisma.order.findMany({
        where: {
          traderId,
          ...(status ? { status: status as never } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: Number(limit ?? 10),
        select: {
          id: true,
          status: true,
          totalUsd: true,
          deliveryFeeUsd: true,
          paymentMethod: true,
          paymentStatus: true,
          createdAt: true,
          deliveredAt: true,
          items: {
            select: { qty: true, product: { select: { name: true } } },
          },
        },
      })

      return { success: true, data: orders }
    }
  )

  // PATCH /api/v1/orders/:id/status — update order status (from dashboard or ngoro app)
  app.patch<{
    Params: { id: string }
    Body: { status: string; deliveryProofUrl?: string; ngoroOperatorId?: string }
  }>('/:id/status', async (req, reply) => {
    const { status, deliveryProofUrl, ngoroOperatorId } = req.body

    const validStatuses = ['PICKING', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED']
    if (!validStatuses.includes(status)) {
      return reply.status(400).send({ success: false, error: 'Invalid status' })
    }

    const updateData: Record<string, unknown> = { status }
    if (status === 'IN_TRANSIT') updateData['dispatchedAt'] = new Date()
    if (status === 'DELIVERED') {
      updateData['deliveredAt'] = new Date()
      if (deliveryProofUrl) updateData['deliveryProofUrl'] = deliveryProofUrl
    }
    if (ngoroOperatorId) updateData['ngoroOperatorId'] = ngoroOperatorId

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: updateData,
    })

    return { success: true, data: order }
  })
}
