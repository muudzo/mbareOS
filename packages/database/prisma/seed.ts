import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding Mbare OS development data...')

  // ─── Suppliers ─────────────────────────────────
  const deltaSupplier = await prisma.supplier.upsert({
    where: { id: 'supplier-delta' },
    update: {},
    create: { id: 'supplier-delta', name: 'Delta Beverages', contact: '+263242700000' },
  })

  const nationalFoods = await prisma.supplier.upsert({
    where: { id: 'supplier-nf' },
    update: {},
    create: { id: 'supplier-nf', name: 'National Foods', contact: '+263242800000' },
  })

  const kefalos = await prisma.supplier.upsert({
    where: { id: 'supplier-kefalos' },
    update: {},
    create: { id: 'supplier-kefalos', name: 'Kefalos Wholesalers', contact: '+263242900000' },
  })

  // ─── Product Categories ─────────────────────────
  const oilCat = await prisma.productCategory.upsert({
    where: { slug: 'cooking-oil' },
    update: {},
    create: { id: 'cat-oil', name: 'Cooking Oil', slug: 'cooking-oil', sortOrder: 1 },
  })

  const beveragesCat = await prisma.productCategory.upsert({
    where: { slug: 'beverages' },
    update: {},
    create: { id: 'cat-bev', name: 'Beverages', slug: 'beverages', sortOrder: 2 },
  })

  const airtimeCat = await prisma.productCategory.upsert({
    where: { slug: 'airtime' },
    update: {},
    create: { id: 'cat-air', name: 'Airtime & Data', slug: 'airtime', sortOrder: 3 },
  })

  const grainCat = await prisma.productCategory.upsert({
    where: { slug: 'grain' },
    update: {},
    create: { id: 'cat-grain', name: 'Grain & Staples', slug: 'grain', sortOrder: 4 },
  })

  // ─── Products ───────────────────────────────────
  const products = await Promise.all([
    prisma.product.upsert({
      where: { sku: 'OIL-2L' },
      update: {},
      create: {
        id: 'prod-oil-2l', name: 'Cooking Oil 2L', sku: 'OIL-2L',
        supplierId: kefalos.id, categoryId: oilCat.id, unit: 'bottle', packSize: 1,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'OIL-5L' },
      update: {},
      create: {
        id: 'prod-oil-5l', name: 'Cooking Oil 5L', sku: 'OIL-5L',
        supplierId: kefalos.id, categoryId: oilCat.id, unit: 'bottle', packSize: 1,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'MAZOE-2L' },
      update: {},
      create: {
        id: 'prod-mazoe', name: 'Mazoe Orange Crush 2L', sku: 'MAZOE-2L',
        supplierId: deltaSupplier.id, categoryId: beveragesCat.id, unit: 'bottle', packSize: 1,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'COKE-500ML' },
      update: {},
      create: {
        id: 'prod-coke', name: 'Coca-Cola 500ml (24 pack)', sku: 'COKE-500ML',
        supplierId: deltaSupplier.id, categoryId: beveragesCat.id, unit: 'crate', packSize: 24,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'AIRTIME-2' },
      update: {},
      create: {
        id: 'prod-airtime-2', name: 'Econet Airtime $2', sku: 'AIRTIME-2',
        supplierId: kefalos.id, categoryId: airtimeCat.id, unit: 'voucher', packSize: 1,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'AIRTIME-5' },
      update: {},
      create: {
        id: 'prod-airtime-5', name: 'Econet Airtime $5', sku: 'AIRTIME-5',
        supplierId: kefalos.id, categoryId: airtimeCat.id, unit: 'voucher', packSize: 1,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'MEAL-10KG' },
      update: {},
      create: {
        id: 'prod-meal', name: 'Roller Meal 10kg', sku: 'MEAL-10KG',
        supplierId: nationalFoods.id, categoryId: grainCat.id, unit: 'bag', packSize: 1,
      },
    }),
    prisma.product.upsert({
      where: { sku: 'BREAD-STD' },
      update: {},
      create: {
        id: 'prod-bread', name: 'Lobels Bread 700g', sku: 'BREAD-STD',
        supplierId: nationalFoods.id, categoryId: grainCat.id, unit: 'loaf', packSize: 1,
      },
    }),
  ])

  // ─── Hub ────────────────────────────────────────
  const hub = await prisma.hub.upsert({
    where: { id: 'hub-mbare-c' },
    update: {},
    create: {
      id: 'hub-mbare-c',
      name: 'Mbare Zone C Hub',
      address: 'Corner Remembrance Drive & Harare St, Mbare',
      lat: -17.8584,
      lng: 31.0461,
      status: 'ACTIVE',
      operatingHours: '06:00-19:00',
    },
  })

  // ─── Market Zone ─────────────────────────────────
  const zone = await prisma.marketZone.upsert({
    where: { id: 'zone-mbare-c' },
    update: {},
    create: {
      id: 'zone-mbare-c',
      name: 'Mbare Zone C',
      city: 'Harare',
      hubId: hub.id,
      deliveryFeeUsd: 2.00,
      minOrderUsd: 10.00,
      etaMinutes: 90,
    },
  })

  // ─── Hub Inventory ───────────────────────────────
  const inventoryData = [
    { productId: 'prod-oil-2l',    qty: 200, price: 5.00 },
    { productId: 'prod-oil-5l',    qty: 80,  price: 11.00 },
    { productId: 'prod-mazoe',     qty: 150, price: 4.00 },
    { productId: 'prod-coke',      qty: 30,  price: 18.00 },
    { productId: 'prod-airtime-2', qty: 500, price: 2.00 },
    { productId: 'prod-airtime-5', qty: 200, price: 5.00 },
    { productId: 'prod-meal',      qty: 100, price: 8.50 },
    { productId: 'prod-bread',     qty: 60,  price: 0.90 },
  ]

  for (const item of inventoryData) {
    await prisma.hubInventory.upsert({
      where: { hubId_productId: { hubId: hub.id, productId: item.productId } },
      update: { qtyAvailable: item.qty, retailPriceUsd: item.price },
      create: {
        hubId: hub.id,
        productId: item.productId,
        qtyAvailable: item.qty,
        retailPriceUsd: item.price,
        reorderThreshold: 20,
      },
    })
  }

  // ─── Test Traders ─────────────────────────────────
  // Use real Zimbabwe phone format: +2637XXXXXXXX
  const traders = await Promise.all([
    prisma.trader.upsert({
      where: { phone: '+263771000001' },
      update: {},
      create: {
        id: 'trader-001',
        phone: '+263771000001',
        name: 'Tendai Moyo',
        businessName: "Tendai's Tuckshop",
        marketZoneId: zone.id,
        stallNumber: 'C-42',
        kycStatus: 'VERIFIED',
        status: 'ACTIVE',
        creditLimitUsd: 0,
        creditScore: 0,
      },
    }),
    prisma.trader.upsert({
      where: { phone: '+263771000002' },
      update: {},
      create: {
        id: 'trader-002',
        phone: '+263771000002',
        name: 'Chipo Dube',
        businessName: "Chipo's General Store",
        marketZoneId: zone.id,
        stallNumber: 'C-17',
        kycStatus: 'VERIFIED',
        status: 'ACTIVE',
        creditLimitUsd: 25,
        creditScore: 62,
      },
    }),
    prisma.trader.upsert({
      where: { phone: '+263771000003' },
      update: {},
      create: {
        id: 'trader-003',
        phone: '+263771000003',
        name: 'Farai Ncube',
        businessName: "Farai's Spaza",
        marketZoneId: zone.id,
        stallNumber: 'C-88',
        kycStatus: 'PENDING',
        status: 'ACTIVE',
        creditLimitUsd: 0,
        creditScore: 0,
      },
    }),
  ])

  // ─── Test Ngoro Operators ─────────────────────────
  await prisma.ngoroOperator.upsert({
    where: { phone: '+263772000001' },
    update: { status: 'AVAILABLE', totalDeliveries: 12, rating: 4.9 },
    create: {
      id: 'ngoro-001',
      phone: '+263772000001',
      name: 'Blessing Sibanda',
      hubId: hub.id,
      status: 'AVAILABLE',
      totalDeliveries: 12,
      rating: 4.9,
    },
  })

  await prisma.ngoroOperator.upsert({
    where: { phone: '+263772000002' },
    update: { status: 'AVAILABLE', totalDeliveries: 8, rating: 4.7 },
    create: {
      id: 'ngoro-002',
      phone: '+263772000002',
      name: 'Tatenda Chirisa',
      hubId: hub.id,
      status: 'AVAILABLE',
      totalDeliveries: 8,
      rating: 4.7,
    },
  })

  await prisma.ngoroOperator.upsert({
    where: { phone: '+263772000003' },
    update: {},
    create: {
      id: 'ngoro-003',
      phone: '+263772000003',
      name: 'Rudo Mupfumira',
      hubId: hub.id,
      status: 'OFFLINE',
      totalDeliveries: 5,
      rating: 4.8,
    },
  })

  console.log('Seed complete!')
  console.log(`  Hub: ${hub.name}`)
  console.log(`  Zone: ${zone.name}`)
  console.log(`  Products: ${products.length}`)
  console.log(`  Traders: ${traders.length}`)
  console.log('')
  console.log('Test trader phones (use in AT simulator):')
  console.log('  +263771000001 (Tendai Moyo)')
  console.log('  +263771000002 (Chipo Dube — has credit)')
  console.log('  +263771000003 (Farai Ncube — pending KYC)')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
