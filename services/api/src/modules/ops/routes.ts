import type { FastifyInstance } from 'fastify'
import { prisma } from '@mbareos/database'
import { z } from 'zod'

export async function opsRoutes(app: FastifyInstance) {
  // ─── Dashboard Stats ─────────────────────────────────────────────────────────
  // GET /api/v1/ops/stats
  app.get('/stats', async () => {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const [
      todayOrders,
      deliveredToday,
      pendingOrders,
      activeRiders,
      lowStockCount,
      weeklyRaw,
      statusCounts,
      topProducts,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: todayStart } },
        select: { totalUsd: true, deliveryFeeUsd: true },
      }),
      prisma.order.count({
        where: { status: 'DELIVERED', deliveredAt: { gte: todayStart } },
      }),
      prisma.order.count({
        where: { status: 'CONFIRMED' },
      }),
      prisma.ngoroOperator.count({
        where: { status: { in: ['AVAILABLE', 'ON_DELIVERY'] } },
      }),
      prisma.$queryRaw<[{ count: number }]>`
        SELECT COUNT(*)::int as count FROM hub_inventory
        WHERE "qtyAvailable" <= "reorderThreshold"
      `.then((r) => Number(r[0]?.count ?? 0)),
      // Weekly GMV (last 7 days)
      prisma.$queryRaw<Array<{ day: string; gmv: number; orders: number }>>`
        SELECT
          to_char("createdAt", 'Dy') as day,
          COALESCE(SUM("totalUsd"), 0)::float as gmv,
          COUNT(*)::int as orders
        FROM orders
        WHERE "createdAt" >= NOW() - INTERVAL '7 days'
        GROUP BY to_char("createdAt", 'Dy'), DATE("createdAt")
        ORDER BY DATE("createdAt")
      `,
      // Orders by status
      prisma.$queryRaw<Array<{ status: string; count: number }>>`
        SELECT status, COUNT(*)::int as count
        FROM orders
        GROUP BY status
      `,
      // Top products today
      prisma.$queryRaw<Array<{ name: string; qty: number; revenue: number }>>`
        SELECT p.name, SUM(oi.qty)::int as qty, SUM(oi."subtotalUsd")::float as revenue
        FROM order_items oi
        JOIN products p ON p.id = oi."productId"
        JOIN orders o ON o.id = oi."orderId"
        WHERE o."createdAt" >= ${todayStart}
        GROUP BY p.name
        ORDER BY revenue DESC
        LIMIT 5
      `,
    ])

    const todayGmvUsd = todayOrders.reduce((s, o) => s + o.totalUsd, 0)

    // Avg delivery time today
    const deliveredOrders = await prisma.order.findMany({
      where: { status: 'DELIVERED', deliveredAt: { gte: todayStart } },
      select: { createdAt: true, deliveredAt: true },
    })
    const avgDeliveryMinutes =
      deliveredOrders.length > 0
        ? Math.round(
            deliveredOrders.reduce((s, o) => {
              const diff = (o.deliveredAt!.getTime() - o.createdAt.getTime()) / 60000
              return s + diff
            }, 0) / deliveredOrders.length
          )
        : 0

    return {
      success: true,
      data: {
        todayOrders: todayOrders.length,
        todayGmvUsd,
        pendingOrders,
        activeRiders,
        deliveredToday,
        avgDeliveryMinutes,
        lowStockCount: typeof lowStockCount === 'number' ? lowStockCount : 0,
        weeklyGmv: weeklyRaw,
        ordersByStatus: statusCounts,
        topProducts,
      },
    }
  })

  // ─── Orders list for ops dashboard ────────────────────────────────────────────
  // GET /api/v1/ops/orders?status=CONFIRMED
  app.get<{ Querystring: { status?: string } }>('/orders', async (req) => {
    const { status } = req.query

    const orders = await prisma.order.findMany({
      where: status ? { status: status as never } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        trader: { select: { name: true, phone: true, stallNumber: true } },
        ngoroOperator: { select: { name: true } },
        _count: { select: { items: true } },
      },
    })

    const data = orders.map((o) => ({
      id: o.id,
      traderId: o.traderId,
      traderName: o.trader.name,
      traderPhone: o.trader.phone,
      stallNumber: o.trader.stallNumber ?? '',
      hubId: o.hubId,
      status: o.status,
      totalUsd: o.totalUsd,
      deliveryFeeUsd: o.deliveryFeeUsd,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      ngoroOperatorId: o.ngoroOperatorId,
      ngoroName: o.ngoroOperator?.name ?? null,
      itemCount: o._count.items,
      createdAt: o.createdAt.toISOString(),
      dispatchedAt: o.dispatchedAt?.toISOString() ?? null,
      deliveredAt: o.deliveredAt?.toISOString() ?? null,
    }))

    return { success: true, data }
  })

  // ─── Riders list for ops dashboard ────────────────────────────────────────────
  // GET /api/v1/ops/riders
  app.get('/riders', async () => {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const operators = await prisma.ngoroOperator.findMany({
      include: {
        orders: {
          where: { status: 'IN_TRANSIT' },
          take: 1,
          select: { id: true, trader: { select: { name: true } } },
        },
        earnings: {
          where: { createdAt: { gte: todayStart } },
          select: { feeUsd: true },
        },
      },
    })

    // Count today's deliveries per operator
    const todayDeliveries = await prisma.order.groupBy({
      by: ['ngoroOperatorId'],
      where: {
        status: 'DELIVERED',
        deliveredAt: { gte: todayStart },
        ngoroOperatorId: { not: null },
      },
      _count: true,
    })
    const deliveryMap = new Map(
      todayDeliveries.map((d) => [d.ngoroOperatorId, d._count])
    )

    const data = operators.map((op) => ({
      id: op.id,
      name: op.name,
      phone: op.phone,
      status: op.status,
      currentLat: op.currentLat,
      currentLng: op.currentLng,
      todayDeliveries: deliveryMap.get(op.id) ?? 0,
      todayEarningsUsd: op.earnings.reduce((s, e) => s + e.feeUsd, 0),
      activeOrderId: op.orders[0]?.id ?? null,
      activeOrderTrader: op.orders[0]?.trader.name ?? null,
      rating: op.rating,
      lastSeenAt: op.lastSeenAt?.toISOString() ?? null,
    }))

    return { success: true, data }
  })

  // ─── Inventory for ops dashboard ──────────────────────────────────────────────
  // GET /api/v1/ops/inventory?hubId=xxx
  app.get<{ Querystring: { hubId?: string } }>('/inventory', async (req, reply) => {
    const { hubId } = req.query
    if (!hubId) {
      return reply.status(400).send({ success: false, error: 'hubId is required' })
    }

    const inventory = await prisma.hubInventory.findMany({
      where: { hubId },
      include: {
        product: {
          select: { name: true, sku: true, category: { select: { name: true } } },
        },
      },
    })

    const data = inventory.map((inv) => ({
      productId: inv.productId,
      productName: inv.product.name,
      sku: inv.product.sku,
      category: inv.product.category.name,
      qtyAvailable: inv.qtyAvailable,
      qtyReserved: inv.qtyReserved,
      retailPriceUsd: inv.retailPriceUsd,
      reorderThreshold: inv.reorderThreshold,
      lastRestockedAt: inv.lastRestockedAt.toISOString(),
      isLow: inv.qtyAvailable <= inv.reorderThreshold,
    }))

    return { success: true, data }
  })

  // ─── Assign rider to order ────────────────────────────────────────────────────
  // POST /api/v1/ops/assign
  const assignSchema = z.object({
    orderId: z.string().min(1),
    riderId: z.string().min(1),
  })

  app.post('/assign', async (req, reply) => {
    const parsed = assignSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: parsed.error.issues.map((i) => i.message).join(', '),
      })
    }

    const { orderId, riderId } = parsed.data

    // Validate order exists and is assignable
    const order = await prisma.order.findUnique({ where: { id: orderId } })
    if (!order) {
      return reply.status(404).send({ success: false, error: 'Order not found' })
    }
    if (order.status !== 'CONFIRMED') {
      return reply.status(400).send({
        success: false,
        error: `Order is ${order.status}, can only assign CONFIRMED orders`,
      })
    }

    // Validate rider exists and is available
    const rider = await prisma.ngoroOperator.findUnique({ where: { id: riderId } })
    if (!rider) {
      return reply.status(404).send({ success: false, error: 'Rider not found' })
    }
    if (rider.status !== 'AVAILABLE') {
      return reply.status(400).send({
        success: false,
        error: `Rider ${rider.name} is ${rider.status}, must be AVAILABLE`,
      })
    }

    // Assign rider + update statuses in a transaction
    const updated = await prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          ngoroOperatorId: riderId,
          status: 'PICKING',
        },
      })

      await tx.ngoroOperator.update({
        where: { id: riderId },
        data: { status: 'ON_DELIVERY' },
      })

      return updatedOrder
    })

    return {
      success: true,
      data: updated,
      message: `Rider ${rider.name} assigned to order ${orderId}`,
    }
  })
}
