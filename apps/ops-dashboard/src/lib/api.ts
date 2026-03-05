// Server-side API fetcher for dashboard pages (SSR)
// All fetches include auth header — set API_SECRET_KEY in env

const BASE = process.env['API_BASE_URL'] ?? 'http://localhost:3000'
const KEY  = process.env['API_SECRET_KEY'] ?? ''

async function apiFetch<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { 'x-api-key': KEY },
      next: { revalidate: 10 }, // 10s cache for dashboard data
    })
    if (!res.ok) return null
    const json = (await res.json()) as { success: boolean; data: T }
    return json.success ? json.data : null
  } catch {
    return null
  }
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export interface DashboardStats {
  todayOrders: number
  todayGmvUsd: number
  pendingOrders: number
  activeRiders: number
  deliveredToday: number
  avgDeliveryMinutes: number
  lowStockCount: number
  weeklyGmv: Array<{ day: string; gmv: number; orders: number }>
  ordersByStatus: Array<{ status: string; count: number }>
  topProducts: Array<{ name: string; qty: number; revenue: number }>
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const data = await apiFetch<DashboardStats>('/api/v1/ops/stats')
  // Return mock data if API not available (for UI development)
  return data ?? mockStats()
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export interface OpsOrder {
  id: string
  traderId: string
  traderName: string
  traderPhone: string
  stallNumber: string
  hubId: string
  status: string
  totalUsd: number
  deliveryFeeUsd: number
  paymentMethod: string
  paymentStatus: string
  ngoroOperatorId: string | null
  ngoroName: string | null
  itemCount: number
  createdAt: string
  dispatchedAt: string | null
  deliveredAt: string | null
}

export async function getOrders(status?: string): Promise<OpsOrder[]> {
  const q = status ? `?status=${status}` : ''
  const data = await apiFetch<OpsOrder[]>(`/api/v1/ops/orders${q}`)
  return data ?? mockOrders()
}

// ─── Riders (Ngoro operators) ──────────────────────────────────────────────────
export interface RiderStatus {
  id: string
  name: string
  phone: string
  status: 'OFFLINE' | 'AVAILABLE' | 'ON_DELIVERY'
  currentLat: number | null
  currentLng: number | null
  todayDeliveries: number
  todayEarningsUsd: number
  activeOrderId: string | null
  activeOrderTrader: string | null
  rating: number
  lastSeenAt: string | null
}

export async function getRiders(): Promise<RiderStatus[]> {
  const data = await apiFetch<RiderStatus[]>('/api/v1/ops/riders')
  return data ?? mockRiders()
}

// ─── Inventory ────────────────────────────────────────────────────────────────
export interface StockItem {
  productId: string
  productName: string
  sku: string
  category: string
  qtyAvailable: number
  qtyReserved: number
  retailPriceUsd: number
  reorderThreshold: number
  lastRestockedAt: string
  isLow: boolean
}

export async function getInventory(hubId: string): Promise<StockItem[]> {
  const data = await apiFetch<StockItem[]>(`/api/v1/ops/inventory?hubId=${hubId}`)
  return data ?? mockInventory()
}

// ─── Mock data (used when API is not running — UI dev mode) ──────────────────

function mockStats(): DashboardStats {
  return {
    todayOrders: 34,
    todayGmvUsd: 1248.50,
    pendingOrders: 6,
    activeRiders: 3,
    deliveredToday: 28,
    avgDeliveryMinutes: 47,
    lowStockCount: 2,
    weeklyGmv: [
      { day: 'Mon', gmv: 820, orders: 22 },
      { day: 'Tue', gmv: 1100, orders: 28 },
      { day: 'Wed', gmv: 960, orders: 25 },
      { day: 'Thu', gmv: 1350, orders: 31 },
      { day: 'Fri', gmv: 1800, orders: 42 },
      { day: 'Sat', gmv: 2100, orders: 48 },
      { day: 'Sun', gmv: 1248, orders: 34 },
    ],
    ordersByStatus: [
      { status: 'DELIVERED', count: 28 },
      { status: 'IN_TRANSIT', count: 4 },
      { status: 'PICKING', count: 2 },
      { status: 'CONFIRMED', count: 3 },
      { status: 'CANCELLED', count: 1 },
    ],
    topProducts: [
      { name: 'Cooking Oil 2L', qty: 88, revenue: 440 },
      { name: 'Mazoe Orange 2L', qty: 62, revenue: 248 },
      { name: 'Airtime $2', qty: 140, revenue: 280 },
      { name: 'Roller Meal 10kg', qty: 35, revenue: 297 },
      { name: 'Lobels Bread', qty: 54, revenue: 48 },
    ],
  }
}

function mockOrders(): OpsOrder[] {
  const statuses = ['CONFIRMED', 'PICKING', 'IN_TRANSIT', 'DELIVERED']
  const traders = [
    { name: 'Tendai Moyo', phone: '+263771000001', stall: 'C-42' },
    { name: 'Chipo Dube', phone: '+263771000002', stall: 'C-17' },
    { name: 'Farai Ncube', phone: '+263771000003', stall: 'C-88' },
    { name: 'Memory Zulu', phone: '+263771000004', stall: 'C-05' },
    { name: 'Blessing Moyo', phone: '+263771000005', stall: 'C-23' },
  ]
  return Array.from({ length: 12 }, (_, i) => {
    const trader = traders[i % traders.length]!
    const status = statuses[i % statuses.length]!
    return {
      id: `order-mock-${String(i).padStart(3, '0')}`,
      traderId: `trader-00${i + 1}`,
      traderName: trader.name,
      traderPhone: trader.phone,
      stallNumber: trader.stall,
      hubId: 'hub-mbare-c',
      status,
      totalUsd: 25 + i * 7.5,
      deliveryFeeUsd: 2,
      paymentMethod: i % 3 === 0 ? 'ECOCASH' : i % 3 === 1 ? 'CASH' : 'CREDIT',
      paymentStatus: status === 'DELIVERED' ? 'CONFIRMED' : 'PENDING',
      ngoroOperatorId: status === 'IN_TRANSIT' || status === 'DELIVERED' ? 'ngoro-001' : null,
      ngoroName: status === 'IN_TRANSIT' || status === 'DELIVERED' ? 'Blessing Sibanda' : null,
      itemCount: 2 + (i % 4),
      createdAt: new Date(Date.now() - i * 18 * 60000).toISOString(),
      dispatchedAt: status === 'IN_TRANSIT' || status === 'DELIVERED'
        ? new Date(Date.now() - i * 10 * 60000).toISOString() : null,
      deliveredAt: status === 'DELIVERED'
        ? new Date(Date.now() - i * 3 * 60000).toISOString() : null,
    }
  })
}

function mockRiders(): RiderStatus[] {
  return [
    {
      id: 'ngoro-001',
      name: 'Blessing Sibanda',
      phone: '+263772000001',
      status: 'ON_DELIVERY',
      currentLat: -17.8591,
      currentLng: 31.0455,
      todayDeliveries: 8,
      todayEarningsUsd: 12.00,
      activeOrderId: 'order-mock-002',
      activeOrderTrader: 'Chipo Dube',
      rating: 4.9,
      lastSeenAt: new Date().toISOString(),
    },
    {
      id: 'ngoro-002',
      name: 'Tatenda Chirisa',
      phone: '+263772000002',
      status: 'AVAILABLE',
      currentLat: -17.8580,
      currentLng: 31.0470,
      todayDeliveries: 6,
      todayEarningsUsd: 9.00,
      activeOrderId: null,
      activeOrderTrader: null,
      rating: 4.7,
      lastSeenAt: new Date(Date.now() - 120000).toISOString(),
    },
    {
      id: 'ngoro-003',
      name: 'Rudo Mupfumira',
      phone: '+263772000003',
      status: 'AVAILABLE',
      currentLat: -17.8600,
      currentLng: 31.0440,
      todayDeliveries: 5,
      todayEarningsUsd: 7.50,
      activeOrderId: null,
      activeOrderTrader: null,
      rating: 4.8,
      lastSeenAt: new Date(Date.now() - 300000).toISOString(),
    },
    {
      id: 'ngoro-004',
      name: 'Pride Dube',
      phone: '+263772000004',
      status: 'OFFLINE',
      currentLat: null,
      currentLng: null,
      todayDeliveries: 9,
      todayEarningsUsd: 13.50,
      activeOrderId: null,
      activeOrderTrader: null,
      rating: 4.6,
      lastSeenAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ]
}

function mockInventory(): StockItem[] {
  return [
    { productId: 'prod-oil-2l',    productName: 'Cooking Oil 2L',       sku: 'OIL-2L',    category: 'Cooking Oil',    qtyAvailable: 142, qtyReserved: 18, retailPriceUsd: 5.00,  reorderThreshold: 20, lastRestockedAt: new Date().toISOString(), isLow: false },
    { productId: 'prod-oil-5l',    productName: 'Cooking Oil 5L',       sku: 'OIL-5L',    category: 'Cooking Oil',    qtyAvailable: 14,  qtyReserved: 4,  retailPriceUsd: 11.00, reorderThreshold: 20, lastRestockedAt: new Date().toISOString(), isLow: true  },
    { productId: 'prod-mazoe',     productName: 'Mazoe Orange Crush 2L', sku: 'MAZOE-2L',  category: 'Beverages',      qtyAvailable: 88,  qtyReserved: 12, retailPriceUsd: 4.00,  reorderThreshold: 30, lastRestockedAt: new Date().toISOString(), isLow: false },
    { productId: 'prod-coke',      productName: 'Coca-Cola 500ml crate', sku: 'COKE-500ML',category: 'Beverages',      qtyAvailable: 12,  qtyReserved: 6,  retailPriceUsd: 18.00, reorderThreshold: 15, lastRestockedAt: new Date().toISOString(), isLow: true  },
    { productId: 'prod-airtime-2', productName: 'Econet Airtime $2',    sku: 'AIRTIME-2', category: 'Airtime & Data', qtyAvailable: 360, qtyReserved: 40, retailPriceUsd: 2.00,  reorderThreshold: 50, lastRestockedAt: new Date().toISOString(), isLow: false },
    { productId: 'prod-airtime-5', productName: 'Econet Airtime $5',    sku: 'AIRTIME-5', category: 'Airtime & Data', qtyAvailable: 155, qtyReserved: 20, retailPriceUsd: 5.00,  reorderThreshold: 30, lastRestockedAt: new Date().toISOString(), isLow: false },
    { productId: 'prod-meal',      productName: 'Roller Meal 10kg',     sku: 'MEAL-10KG', category: 'Grain & Staples',qtyAvailable: 65,  qtyReserved: 8,  retailPriceUsd: 8.50,  reorderThreshold: 20, lastRestockedAt: new Date().toISOString(), isLow: false },
    { productId: 'prod-bread',     productName: 'Lobels Bread 700g',    sku: 'BREAD-STD', category: 'Grain & Staples',qtyAvailable: 24,  qtyReserved: 6,  retailPriceUsd: 0.90,  reorderThreshold: 30, lastRestockedAt: new Date().toISOString(), isLow: false },
  ]
}
