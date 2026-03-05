// USSD State Machine Router
// Receives current session + user input, returns next screen text

import type { UssdSession } from '@mbareos/types'
import { api } from './api.js'
import * as screens from './screens.js'

const DEFAULT_HUB_ID = 'hub-mbare-c'
const DEFAULT_ZONE_ID = 'zone-mbare-c'

interface RouterResult {
  text: string           // the USSD response (CON or END)
  session: UssdSession   // updated session to persist
}

export async function route(
  session: UssdSession,
  input: string  // the LAST user input (single step, not full chain)
): Promise<RouterResult> {

  // Helper to return with updated state
  const next = (text: string, updates: Partial<UssdSession>): RouterResult => ({
    text,
    session: { ...session, ...updates },
  })

  switch (session.state) {

    // ─── Initial entry ──────────────────────────────────────────────────────
    case 'MAIN_MENU': {
      // Check if trader is registered
      const trader = await api.getTrader(session.phone)

      if (!trader && input === '') {
        // First time caller — offer registration
        return next(screens.notRegistered(), { state: 'MAIN_MENU' })
      }

      if (!trader && input === '1') {
        return next(screens.askName(), { state: 'REGISTER_NAME' })
      }

      if (!trader && input !== '1') {
        return next(screens.notRegistered(), { state: 'MAIN_MENU' })
      }

      // Registered trader — show main menu or route choice
      if (input === '' || input === '0') {
        return next(screens.mainMenu(), { state: 'MAIN_MENU', traderId: trader?.id })
      }

      if (input === '1') {
        const text = await screens.categoryMenu()
        return next(text, { state: 'BROWSE_CATEGORY', traderId: trader?.id })
      }

      if (input === '2') {
        const text = await screens.trackOrder(trader!.id)
        return next(text, { state: 'MAIN_MENU' })
      }

      if (input === '3') {
        const accountData = await api.getTrader(session.phone)
        if (!accountData) return next(screens.genericError(), { state: 'MAIN_MENU' })
        // Fetch full account (re-use trader data)
        const text = screens.accountScreen({
          name: accountData.name ?? session.phone,
          creditLimitUsd: accountData.creditLimitUsd,
          creditUsedUsd: accountData.creditUsedUsd,
          floatBalanceUsd: accountData.floatBalanceUsd,
          insuranceActive: accountData.insuranceActive,
          ordersCount: 0,
        })
        return next(text, { state: 'MY_ACCOUNT', traderId: accountData.id })
      }

      if (input === '4') {
        return next(screens.helpScreen(), { state: 'MAIN_MENU' })
      }

      return next(screens.mainMenu(), { state: 'MAIN_MENU' })
    }

    // ─── Registration ───────────────────────────────────────────────────────
    case 'REGISTER_NAME': {
      if (!input.trim()) {
        return next(screens.askName(), { state: 'REGISTER_NAME' })
      }
      return next(screens.askBusinessName(), {
        state: 'REGISTER_BUSINESS',
        registrationData: { phone: session.phone, name: input.trim() },
      })
    }

    case 'REGISTER_BUSINESS': {
      if (!input.trim()) {
        return next(screens.askBusinessName(), { state: 'REGISTER_BUSINESS' })
      }
      const regData = {
        phone: session.phone,
        name: session.registrationData?.name ?? '',
        businessName: input.trim(),
        marketZoneId: DEFAULT_ZONE_ID,
      }
      const trader = await api.registerTrader(regData)
      if (!trader) return next(screens.genericError(), { state: 'MAIN_MENU' })
      return next(screens.registrationComplete(regData.name), { state: 'MAIN_MENU' })
    }

    // ─── Browse Categories ──────────────────────────────────────────────────
    case 'BROWSE_CATEGORY': {
      if (input === '0') {
        return next(screens.mainMenu(), { state: 'MAIN_MENU' })
      }

      const cats = await api.getCategories(DEFAULT_HUB_ID)
      if (!cats) return next(screens.genericError(), { state: 'MAIN_MENU' })

      const idx = parseInt(input, 10) - 1
      const cat = cats[idx]
      if (!cat) {
        const text = await screens.categoryMenu()
        return next(text, { state: 'BROWSE_CATEGORY' })
      }

      const text = await screens.productMenu(cat.slug)
      return next(text, { state: 'BROWSE_PRODUCTS', selectedCategory: cat.slug })
    }

    // ─── Browse Products ────────────────────────────────────────────────────
    case 'BROWSE_PRODUCTS': {
      if (input === '0') {
        const text = await screens.categoryMenu()
        return next(text, { state: 'BROWSE_CATEGORY' })
      }

      const products = await api.getProducts(DEFAULT_HUB_ID, session.selectedCategory)
      if (!products) return next(screens.genericError(), { state: 'MAIN_MENU' })

      const idx = parseInt(input, 10) - 1
      const inv = products[idx]
      if (!inv) {
        const text = await screens.productMenu(session.selectedCategory ?? '')
        return next(text, { state: 'BROWSE_PRODUCTS' })
      }

      // Ask quantity
      return next(screens.askQty(inv.product.name), {
        state: 'BROWSE_PRODUCTS',
        // Temporarily store selected product in cart (will confirm qty next)
        cart: [
          ...session.cart,
          {
            productId: inv.product.id,
            qty: 0, // placeholder, confirmed next input
            name: inv.product.name,
            priceUsd: inv.retailPriceUsd,
          },
        ],
      })
    }

    // ─── Cart Review ────────────────────────────────────────────────────────
    case 'CART_REVIEW': {
      if (input === '0') {
        // Cancel — clear cart
        return next(screens.mainMenu(), { state: 'MAIN_MENU', cart: [] })
      }

      if (input === '1') {
        // EcoCash
        return await initiateOrder(session, 'ECOCASH', next)
      }
      if (input === '2') {
        // Cash on delivery
        return await initiateOrder(session, 'CASH', next)
      }
      if (input === '3') {
        // Credit
        return await initiateOrder(session, 'CREDIT', next)
      }

      return next(screens.cartReview(session), { state: 'CART_REVIEW' })
    }

    // ─── Awaiting EcoCash approval ──────────────────────────────────────────
    case 'AWAITING_ECOCASH': {
      if (input === '1') {
        // Trader says they approved — check payment status
        const orderId = session.pendingOrderId
        if (!orderId) return next(screens.genericError(), { state: 'MAIN_MENU' })

        // Poll payment status
        const paymentStatus = await pollPaymentStatus(orderId)
        if (paymentStatus === 'CONFIRMED') {
          return next(screens.orderConfirmed(orderId), { state: 'MAIN_MENU', cart: [] })
        } else {
          // Still pending — prompt again
          return next(
            screens.ecocashPending(session.phone),
            { state: 'AWAITING_ECOCASH' }
          )
        }
      }

      if (input === '0') {
        return next(screens.orderFailed(), { state: 'MAIN_MENU', cart: [] })
      }

      return next(screens.ecocashPending(session.phone), { state: 'AWAITING_ECOCASH' })
    }

    // ─── My Account ─────────────────────────────────────────────────────────
    case 'MY_ACCOUNT': {
      if (input === '0') {
        return next(screens.mainMenu(), { state: 'MAIN_MENU' })
      }
      // TODO: credit repayment flow
      return next(screens.mainMenu(), { state: 'MAIN_MENU' })
    }

    default:
      return next(screens.mainMenu(), { state: 'MAIN_MENU' })
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function initiateOrder(
  session: UssdSession,
  paymentMethod: string,
  next: (text: string, updates: Partial<UssdSession>) => RouterResult
): Promise<RouterResult> {
  const traderId = session.traderId
  if (!traderId) return next(screens.genericError(), { state: 'MAIN_MENU' })

  const validCart = session.cart.filter((i) => i.qty > 0)
  if (validCart.length === 0) return next(screens.mainMenu(), { state: 'MAIN_MENU', cart: [] })

  const order = await api.createOrder({
    traderId,
    hubId: DEFAULT_HUB_ID,
    items: validCart.map((i) => ({ productId: i.productId, qty: i.qty })),
    paymentMethod,
  })

  if (!order) return next(screens.orderFailed(), { state: 'MAIN_MENU', cart: [] })

  if (paymentMethod === 'ECOCASH') {
    const total = validCart.reduce((s, i) => s + i.priceUsd * i.qty, 0) + 2
    await api.initiateEcocash(order.id, session.phone, total)
    return next(screens.ecocashPending(session.phone), {
      state: 'AWAITING_ECOCASH',
      pendingOrderId: order.id,
      cart: validCart,
    })
  }

  // Cash or Credit — order confirmed immediately
  return next(screens.orderConfirmed(order.id), {
    state: 'MAIN_MENU',
    cart: [],
    pendingOrderId: undefined,
  })
}

async function pollPaymentStatus(orderId: string): Promise<string> {
  try {
    const res = await fetch(
      `${process.env['API_BASE_URL'] ?? 'http://localhost:3000'}/api/v1/payments/${orderId}/status`
    )
    if (!res.ok) return 'PENDING'
    const json = (await res.json()) as { data: { status: string } }
    return json.data.status
  } catch {
    return 'PENDING'
  }
}
