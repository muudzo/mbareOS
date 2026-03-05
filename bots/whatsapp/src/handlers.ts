// WhatsApp conversation handlers — one function per state transition
// Each handler: receives session + input → sends reply(s) → returns updated session

import type { WhatsAppSession } from '@mbareos/types'
import { sendText, sendButtons, sendList } from './360dialog.js'

const BASE = process.env['API_BASE_URL'] ?? 'http://localhost:3000'
const DEFAULT_HUB_ID = 'hub-mbare-c'
const DEFAULT_ZONE_ID = 'zone-mbare-c'

// ─── API helpers ─────────────────────────────────────────────────────────────
async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`)
    if (!res.ok) return null
    const json = (await res.json()) as { success: boolean; data: T }
    return json.success ? json.data : null
  } catch {
    return null
  }
}

async function apiPost<T>(path: string, body: unknown): Promise<{ data: T | null; error?: string }> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = (await res.json()) as { success: boolean; data: T; error?: string }
    return { data: json.success ? json.data : null, error: json.error }
  } catch {
    return { data: null, error: 'Network error' }
  }
}

// ─── Welcome / Main Menu ──────────────────────────────────────────────────────
export async function handleWelcome(session: WhatsAppSession): Promise<WhatsAppSession> {
  const trader = await apiGet<{ id: string; name: string }>(`/api/v1/traders/${encodeURIComponent('+' + session.phone)}`)

  if (!trader) {
    await sendButtons(session.phone, `Welcome to *MbareOS*! Zimbabwe's market delivery service.\n\nGet goods delivered to your stall without leaving your shop.\n\nAre you a trader?`, [
      { id: 'register', title: 'Register me' },
      { id: 'learn_more', title: 'Learn more' },
    ])
    return { ...session, state: 'REGISTERING' }
  }

  await sendButtons(
    session.phone,
    `Welcome back, *${trader.name}*! What do you need today?`,
    [
      { id: 'order', title: 'Order goods' },
      { id: 'track', title: 'Track order' },
      { id: 'account', title: 'My account' },
    ]
  )
  return { ...session, state: 'IDLE', traderId: trader.id }
}

// ─── Registration ─────────────────────────────────────────────────────────────
export async function handleRegistering(
  session: WhatsAppSession,
  input: string
): Promise<WhatsAppSession> {
  if (!session.registrationData?.name) {
    await sendText(session.phone, `Please enter your *full name*:`)
    return { ...session, state: 'REGISTERING', registrationData: {} }
  }

  if (!session.registrationData?.businessName) {
    await sendText(session.phone, `Enter your *business name*\n(e.g. Tendai's Tuckshop):`)
    return {
      ...session,
      registrationData: { ...session.registrationData, name: input },
    }
  }

  // Have name + business name — register
  const { data: trader } = await apiPost<{ id: string; name: string }>('/api/v1/traders/register', {
    phone: '+' + session.phone,
    name: session.registrationData.name,
    businessName: input,
    marketZoneId: DEFAULT_ZONE_ID,
  })

  if (!trader) {
    await sendText(session.phone, `Registration failed. Please try again or call 0771 000 000`)
    return { ...session, state: 'IDLE' }
  }

  await sendButtons(
    session.phone,
    `You're registered, *${session.registrationData.name}*! MbareOS will deliver goods to your stall.\n\nWhat would you like to do first?`,
    [
      { id: 'order', title: 'Place first order' },
      { id: 'account', title: 'View my account' },
    ]
  )
  return { ...session, state: 'IDLE', traderId: trader.id }
}

// ─── Order: Category Selection ────────────────────────────────────────────────
export async function handleOrderStart(session: WhatsAppSession): Promise<WhatsAppSession> {
  const cats = await apiGet<Array<{ id: string; name: string; slug: string }>>(
    `/api/v1/products/categories?hubId=${DEFAULT_HUB_ID}`
  )

  if (!cats || cats.length === 0) {
    await sendText(session.phone, `Sorry, no products available right now. Try again later or call 0771 000 000`)
    return { ...session, state: 'IDLE' }
  }

  await sendList(
    session.phone,
    `What are you ordering today?`,
    'Choose category',
    [
      {
        title: 'Product Categories',
        rows: cats.map((c) => ({ id: `cat:${c.slug}`, title: c.name })),
      },
    ]
  )
  return { ...session, state: 'ORDERING_CATEGORY', cart: [] }
}

// ─── Order: Product Selection ─────────────────────────────────────────────────
export async function handleCategorySelected(
  session: WhatsAppSession,
  categorySlug: string
): Promise<WhatsAppSession> {
  const products = await apiGet<Array<{
    qtyAvailable: number
    retailPriceUsd: number
    product: { id: string; name: string; unit: string }
  }>>(`/api/v1/products?hubId=${DEFAULT_HUB_ID}&category=${categorySlug}`)

  if (!products || products.length === 0) {
    await sendText(session.phone, `No products available in this category. Reply *menu* to go back.`)
    return session
  }

  // Max 10 items in list
  const rows = products.slice(0, 10).map((inv) => ({
    id: `product:${inv.product.id}:${inv.retailPriceUsd}`,
    title: inv.product.name,
    description: `$${inv.retailPriceUsd.toFixed(2)} per ${inv.product.unit}`,
  }))

  await sendList(session.phone, `*${categorySlug.replace('-', ' ').toUpperCase()}*\nChoose a product:`, 'Select product', [
    { title: 'Available now', rows },
  ])

  return { ...session, state: 'ORDERING_PRODUCTS', selectedCategory: categorySlug }
}

// ─── Order: Quantity ──────────────────────────────────────────────────────────
export async function handleProductSelected(
  session: WhatsAppSession,
  productId: string,
  priceUsd: number,
  productName: string
): Promise<WhatsAppSession> {
  await sendText(
    session.phone,
    `*${productName}* — $${priceUsd.toFixed(2)} each\n\nHow many do you need? Reply with a number (e.g. *5*)`
  )
  // Store pending product in cart with qty 0 until confirmed
  const newCart = [...session.cart, { productId, qty: 0, name: productName, priceUsd }]
  return { ...session, state: 'ORDERING_PRODUCTS', cart: newCart }
}

// ─── Order: Cart Review ───────────────────────────────────────────────────────
export async function handleCartReview(session: WhatsAppSession): Promise<WhatsAppSession> {
  const validCart = session.cart.filter((i) => i.qty > 0)

  if (validCart.length === 0) {
    await sendText(session.phone, `Your basket is empty. Reply *order* to add items.`)
    return { ...session, state: 'IDLE' }
  }

  const lines = validCart.map((i) => `${i.qty}x ${i.name} — $${(i.qty * i.priceUsd).toFixed(2)}`).join('\n')
  const total = validCart.reduce((s, i) => s + i.qty * i.priceUsd, 0)

  await sendButtons(
    session.phone,
    `*Your basket:*\n${lines}\n─────────────────\nGoods: $${total.toFixed(2)}\nDelivery: $2.00\n*Total: $${(total + 2).toFixed(2)}*\n\nHow do you want to pay?`,
    [
      { id: 'pay:ECOCASH', title: 'EcoCash' },
      { id: 'pay:CASH', title: 'Cash on delivery' },
      { id: 'pay:CREDIT', title: 'Pay on credit' },
    ]
  )

  return { ...session, state: 'ORDERING_CART', cart: validCart }
}

// ─── Order: Place Order ───────────────────────────────────────────────────────
export async function handlePlaceOrder(
  session: WhatsAppSession,
  paymentMethod: string
): Promise<WhatsAppSession> {
  if (!session.traderId) {
    await sendText(session.phone, `Please register first. Reply *hi* to start.`)
    return { ...session, state: 'IDLE' }
  }

  const { data: order, error } = await apiPost<{ id: string; status: string; totalUsd: number }>(
    '/api/v1/orders',
    {
      traderId: session.traderId,
      hubId: DEFAULT_HUB_ID,
      items: session.cart.map((i) => ({ productId: i.productId, qty: i.qty })),
      paymentMethod,
    }
  )

  if (!order) {
    await sendText(session.phone, `Order failed: ${error ?? 'Unknown error'}. Please try again.`)
    return { ...session, state: 'IDLE' }
  }

  const shortId = order.id.slice(-6).toUpperCase()

  if (paymentMethod === 'ECOCASH') {
    const total = session.cart.reduce((s, i) => s + i.qty * i.priceUsd, 0) + 2
    await apiPost('/api/v1/payments/ecocash/initiate', {
      orderId: order.id,
      phone: '+' + session.phone,
      amount: total,
    })
    await sendText(
      session.phone,
      `EcoCash request sent to your phone!\n\nApprove it now, then reply *YES* to confirm.\n\nOrder #MOS-${shortId} — $${order.totalUsd.toFixed(2)}`
    )
    return { ...session, state: 'AWAITING_ECOCASH', pendingOrderId: order.id, cart: [] }
  }

  // Cash or credit — immediate confirmation
  await sendButtons(
    session.phone,
    `*Order confirmed!* #MOS-${shortId}\n\nYour goods will arrive today 2-4pm by Ngoro.\n\nNgoro will collect $${(order.totalUsd + 2).toFixed(2)} on delivery.`,
    [
      { id: 'track', title: 'Track order' },
      { id: 'order', title: 'Order more' },
    ]
  )

  return { ...session, state: 'IDLE', cart: [], pendingOrderId: order.id }
}

// ─── Track Order ──────────────────────────────────────────────────────────────
export async function handleTrackOrder(session: WhatsAppSession): Promise<WhatsAppSession> {
  if (!session.traderId) {
    await sendText(session.phone, `You need to be registered to track orders. Reply *hi* to start.`)
    return session
  }

  const orders = await apiGet<Array<{
    id: string
    status: string
    totalUsd: number
    createdAt: string
    ngoroOperator?: { name: string }
  }>>(`/api/v1/orders?traderId=${session.traderId}&limit=3`)

  if (!orders || orders.length === 0) {
    await sendButtons(session.phone, `You have no recent orders.`, [
      { id: 'order', title: 'Place first order' },
    ])
    return { ...session, state: 'IDLE' }
  }

  const STATUS_EMOJI: Record<string, string> = {
    CONFIRMED: 'Confirmed',
    PICKING: 'Being prepared',
    IN_TRANSIT: 'On the way!',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
  }

  const latest = orders[0]!
  const shortId = latest.id.slice(-6).toUpperCase()
  const status = STATUS_EMOJI[latest.status] ?? latest.status
  const ngoro = latest.ngoroOperator?.name ? `\nNgoro: ${latest.ngoroOperator.name}` : ''

  await sendButtons(
    session.phone,
    `*Order #MOS-${shortId}*\nStatus: *${status}*\nTotal: $${latest.totalUsd.toFixed(2)}${ngoro}\n\nFor urgent help call: 0771 000 000`,
    [
      { id: 'order', title: 'New order' },
      { id: 'account', title: 'My account' },
    ]
  )

  return { ...session, state: 'IDLE' }
}

// ─── Account ──────────────────────────────────────────────────────────────────
export async function handleAccount(session: WhatsAppSession): Promise<WhatsAppSession> {
  if (!session.traderId) {
    await handleWelcome(session)
    return session
  }

  const account = await apiGet<{
    name: string
    creditLimitUsd: number
    creditUsedUsd: number
    floatBalanceUsd: number
    insuranceActive: boolean
    ordersCount: number
    creditAvailableUsd: number
  }>(`/api/v1/traders/${encodeURIComponent('+' + session.phone)}/account`)

  if (!account) {
    await sendText(session.phone, `Could not load account. Try again or call 0771 000 000`)
    return session
  }

  const insStatus = account.insuranceActive ? 'Active (free stock insurance)' : 'Not active yet'

  await sendButtons(
    session.phone,
    `*Your MbareOS Account*\n\nCredit available: $${account.creditAvailableUsd.toFixed(2)}\nFloat savings: $${account.floatBalanceUsd.toFixed(2)}\nInsurance: ${insStatus}\nTotal orders: ${account.ordersCount}\n\nInsurance activates after 3 orders!`,
    [
      { id: 'order', title: 'Place order' },
      { id: 'support', title: 'Need help?' },
    ]
  )

  return { ...session, state: 'IDLE' }
}
