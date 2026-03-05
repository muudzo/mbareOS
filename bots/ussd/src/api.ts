// Thin API client for the USSD bot to call the main API
// Keeps USSD bot stateless — all data lives in the API + DB

const BASE = process.env['API_BASE_URL'] ?? 'http://localhost:3000'

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`)
    if (!res.ok) return null
    const json = (await res.json()) as { success: boolean; data: T }
    return json.success ? json.data : null
  } catch {
    return null
  }
}

async function post<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = (await res.json()) as { success: boolean; data: T; error?: string }
    if (!json.success) throw new Error(json.error)
    return json.data
  } catch {
    return null
  }
}

interface Trader {
  id: string
  name: string
  creditLimitUsd: number
  creditUsedUsd: number
  floatBalanceUsd: number
  insuranceActive: boolean
  marketZone: { hubId: string }
}

interface Category {
  id: string
  name: string
  slug: string
}

interface InventoryItem {
  qtyAvailable: number
  retailPriceUsd: number
  product: { id: string; name: string; unit: string }
}

interface Order {
  id: string
  status: string
  totalUsd: number
  ngoroOperator?: { name: string }
}

export const api = {
  getTrader: (phone: string) =>
    get<Trader>(`/api/v1/traders/${encodeURIComponent(phone)}`),

  registerTrader: (data: {
    phone: string
    name: string
    businessName: string
    marketZoneId: string
  }) => post<Trader>('/api/v1/traders/register', data),

  getCategories: (hubId: string) =>
    get<Category[]>(`/api/v1/products/categories?hubId=${hubId}`),

  getProducts: (hubId: string, category?: string) =>
    get<InventoryItem[]>(
      `/api/v1/products?hubId=${hubId}${category ? `&category=${category}` : ''}`
    ),

  createOrder: (data: {
    traderId: string
    hubId: string
    items: Array<{ productId: string; qty: number }>
    paymentMethod: string
  }) => post<Order>('/api/v1/orders', data),

  getOrder: (id: string) => get<Order>(`/api/v1/orders/${id}`),

  getTraderOrders: (traderId: string) =>
    get<Order[]>(`/api/v1/orders?traderId=${traderId}&limit=5`),

  initiateEcocash: (orderId: string, phone: string, amount: number) =>
    post('/api/v1/payments/ecocash/initiate', { orderId, phone, amount }),
}
