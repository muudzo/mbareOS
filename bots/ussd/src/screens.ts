// All USSD screens — every string must be ≤182 characters
// CON = session continues, END = session ends
// Test every screen in Africa's Talking simulator first

import { api } from './api.js'
import type { UssdSession } from '@mbareos/types'

// Default hub for pilot (Mbare Zone C)
const DEFAULT_HUB_ID = 'hub-mbare-c'
const DEFAULT_ZONE_ID = 'zone-mbare-c'

// ─── Main Menu ────────────────────────────────────────────────────────────────
export function mainMenu(): string {
  return `CON MbareOS
1. Order goods
2. Track order
3. My account
4. Help
0. Exit`
}

// ─── Registration Flow ────────────────────────────────────────────────────────
export function askName(): string {
  return `CON Welcome to MbareOS!
To register, enter your full name:`
}

export function askBusinessName(): string {
  return `CON Enter your business name
(e.g. Tendai's Tuckshop):`
}

export function registrationComplete(name: string): string {
  return `END Welcome ${name}!
You are registered with MbareOS.
Dial again to place your first order.`
}

// ─── Categories ───────────────────────────────────────────────────────────────
export async function categoryMenu(): Promise<string> {
  const cats = await api.getCategories(DEFAULT_HUB_ID)
  if (!cats || cats.length === 0) {
    return `END Sorry, no products available now.
Try again later or call 0771 000 000`
  }

  const lines = cats.map((c, i) => `${i + 1}. ${c.name}`)
  return `CON Choose category:
${lines.join('\n')}
0. Back`
}

// ─── Products in Category ──────────────────────────────────────────────────────
export async function productMenu(categorySlug: string, page = 0): Promise<string> {
  const products = await api.getProducts(DEFAULT_HUB_ID, categorySlug)
  if (!products || products.length === 0) {
    return `CON No products in this category.
0. Back to categories`
  }

  // Show max 5 products per page (USSD 182 char limit)
  const PAGE_SIZE = 5
  const start = page * PAGE_SIZE
  const slice = products.slice(start, start + PAGE_SIZE)

  const lines = slice.map(
    (inv, i) => `${start + i + 1}. ${inv.product.name} $${inv.retailPriceUsd.toFixed(2)}`
  )

  const hasMore = products.length > start + PAGE_SIZE
  return `CON ${categorySlug.replace('-', ' ').toUpperCase()}:
${lines.join('\n')}${hasMore ? '\n6. More...' : ''}
Enter number to add to basket
0. Back`
}

// ─── Cart ──────────────────────────────────────────────────────────────────────
export function cartReview(session: UssdSession): string {
  if (session.cart.length === 0) {
    return `CON Your basket is empty.
1. Order goods
0. Back`
  }

  const total = session.cart.reduce((s, i) => s + i.priceUsd * i.qty, 0)
  const lines = session.cart
    .map((i) => `${i.qty}x ${i.name.substring(0, 12)} $${(i.priceUsd * i.qty).toFixed(2)}`)
    .join('\n')

  return `CON Your basket:
${lines}
Total: $${total.toFixed(2)} + $2 delivery

1. EcoCash
2. Cash on delivery
3. Pay with credit
0. Cancel`
}

export function itemAddedToCart(name: string, qty: number, cartSize: number): string {
  return `CON Added ${qty}x ${name}
Cart: ${cartSize} item(s)

1. View cart & checkout
2. Add more items
0. Cancel order`
}

export function askQty(productName: string): string {
  return `CON How many ${productName}?
Enter quantity (1-99):`
}

// ─── Payment ───────────────────────────────────────────────────────────────────
export function ecocashPending(phone: string): string {
  return `CON EcoCash request sent to ${phone}
Approve on your phone.

Once approved, reply:
1. I approved it
0. Cancel payment`
}

export function orderConfirmed(orderId: string): string {
  // Keep short — trader needs the ID
  const shortId = orderId.slice(-6).toUpperCase()
  return `END Order confirmed! #MOS-${shortId}
Delivery: today 2-4pm by Ngoro
Track: *211# then option 2
SMS confirmation sent.`
}

export function orderFailed(): string {
  return `END Order failed. Payment not received.
Try again or call 0771 000 000
Your basket was not charged.`
}

// ─── Order Tracking ────────────────────────────────────────────────────────────
const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: 'Confirmed, preparing',
  PICKING: 'Being picked at hub',
  IN_TRANSIT: 'Ngoro on the way!',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  FAILED: 'Failed',
}

export async function trackOrder(traderId: string): Promise<string> {
  const orders = await api.getTraderOrders(traderId)
  if (!orders || orders.length === 0) {
    return `END No recent orders found.
Place your first order: *211#`
  }

  const latest = orders[0]
  if (!latest) {
    return `END No orders found.`
  }
  const status = STATUS_LABELS[latest.status] ?? latest.status
  const shortId = latest.id.slice(-6).toUpperCase()

  return `END Latest order: #MOS-${shortId}
Status: ${status}
Amount: $${latest.totalUsd.toFixed(2)}
${latest.ngoroOperator ? `Ngoro: ${latest.ngoroOperator.name}` : ''}

For support: 0771 000 000`
}

// ─── Account ──────────────────────────────────────────────────────────────────
export function accountScreen(trader: {
  name: string
  creditLimitUsd: number
  creditUsedUsd: number
  floatBalanceUsd: number
  insuranceActive: boolean
  ordersCount: number
}): string {
  const creditAvail = trader.creditLimitUsd - trader.creditUsedUsd
  return `CON ${trader.name}
Credit: $${creditAvail.toFixed(2)} avail
Float: $${trader.floatBalanceUsd.toFixed(2)}
Insurance: ${trader.insuranceActive ? 'ACTIVE' : 'Inactive'}
Orders: ${trader.ordersCount}

1. Repay credit
0. Back`
}

// ─── Help ─────────────────────────────────────────────────────────────────────
export function helpScreen(): string {
  return `END MbareOS Help
Order goods delivered to your stall.
Place order: *211# option 1
Track order: *211# option 2
Support: Call 0771 000 000
WhatsApp: +263771000000`
}

// ─── Error Screens ────────────────────────────────────────────────────────────
export function genericError(): string {
  return `END Something went wrong.
Please try again.
Support: 0771 000 000`
}

export function notRegistered(): string {
  return `CON You are not registered.
Register now?
1. Yes, register me
0. Exit`
}
