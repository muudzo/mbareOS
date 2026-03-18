import type { FastifyInstance } from 'fastify'
import { prisma } from '@mbareos/database'

export async function paymentRoutes(app: FastifyInstance) {
  // POST /api/v1/payments/ecocash/initiate
  // Called by bot after trader selects EcoCash
  app.post('/ecocash/initiate', async (req, reply) => {
    const { orderId, phone, amount } = req.body as {
      orderId: string
      phone: string
      amount: number
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } })
    if (!order) {
      return reply.status(404).send({ success: false, error: 'Order not found' })
    }

    // Create pending payment record
    await prisma.payment.upsert({
      where: { orderId },
      update: { status: 'PENDING' },
      create: {
        orderId,
        amount,
        method: 'ECOCASH',
        status: 'PENDING',
      },
    })

    // TODO: Call EcoCash Merchant API to send push USSD to trader's phone
    // For now, log and return pending (sandbox mode)
    req.log.info(`[EcoCash] Push sent to ${phone} for $${amount} (Order ${orderId})`)

    return {
      success: true,
      data: {
        orderId,
        status: 'PENDING',
        message: `EcoCash request sent to ${phone}. Approve on your phone.`,
      },
    }
  })

  // POST /api/v1/payments/ecocash/callback — EcoCash webhook
  app.post('/ecocash/callback', async (req, reply) => {
    const payload = req.body as {
      transactionId: string
      orderReference: string
      amount: number
      status: 'SUCCESS' | 'FAILED' | 'PENDING'
      phone: string
      timestamp: string
    }

    // TODO: Verify EcoCash webhook signature header

    const order = await prisma.order.findUnique({
      where: { id: payload.orderReference },
      include: { trader: { select: { phone: true } } },
    })

    if (!order) {
      return reply.status(200).send({ received: true }) // Always 200 to EcoCash
    }

    if (payload.status === 'SUCCESS') {
      await prisma.$transaction([
        prisma.payment.update({
          where: { orderId: order.id },
          data: {
            status: 'CONFIRMED',
            providerRef: payload.transactionId,
            confirmedAt: new Date(),
            webhookData: payload as never,
          },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: { paymentStatus: 'CONFIRMED', status: 'PICKING' },
        }),
      ])

      // TODO: Send WhatsApp/SMS confirmation to trader
      req.log.info(`[EcoCash] Payment confirmed for order ${order.id}`)
    } else if (payload.status === 'FAILED') {
      await prisma.payment.update({
        where: { orderId: order.id },
        data: { status: 'FAILED', webhookData: payload as never },
      })
    }

    return reply.status(200).send({ received: true })
  })

  // GET /api/v1/payments/:orderId/status — bot polls this after initiating EcoCash
  app.get<{ Params: { orderId: string } }>('/:orderId/status', async (req, reply) => {
    const payment = await prisma.payment.findUnique({
      where: { orderId: req.params.orderId },
      select: { status: true, confirmedAt: true, providerRef: true },
    })

    if (!payment) {
      return reply.status(404).send({ success: false, error: 'Payment not found' })
    }

    return { success: true, data: payment }
  })
}
