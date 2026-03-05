import type { FastifyInstance } from 'fastify'
import { prisma } from '@mbareos/database'

export async function productRoutes(app: FastifyInstance) {
  // GET /api/v1/products?hubId=xxx&category=cooking-oil
  // Used by USSD + WhatsApp bots to show catalog
  app.get<{
    Querystring: { hubId?: string; category?: string }
  }>('/', async (req, reply) => {
    const { hubId, category } = req.query

    if (!hubId) {
      return reply.status(400).send({ success: false, error: 'hubId is required' })
    }

    const inventory = await prisma.hubInventory.findMany({
      where: {
        hubId,
        qtyAvailable: { gt: 0 },
        product: {
          isActive: true,
          ...(category ? { category: { slug: category } } : {}),
        },
      },
      select: {
        qtyAvailable: true,
        retailPriceUsd: true,
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            unit: true,
            packSize: true,
            category: { select: { name: true, slug: true } },
          },
        },
      },
      orderBy: { product: { category: { sortOrder: 'asc' } } },
    })

    return { success: true, data: inventory }
  })

  // GET /api/v1/products/categories?hubId=xxx
  // Returns categories that have stock — used for bot menus
  app.get<{ Querystring: { hubId?: string } }>('/categories', async (req, reply) => {
    const { hubId } = req.query

    if (!hubId) {
      return reply.status(400).send({ success: false, error: 'hubId is required' })
    }

    const categories = await prisma.productCategory.findMany({
      where: {
        isActive: true,
        products: {
          some: {
            isActive: true,
            inventory: { some: { hubId, qtyAvailable: { gt: 0 } } },
          },
        },
      },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true, slug: true },
    })

    return { success: true, data: categories }
  })
}
