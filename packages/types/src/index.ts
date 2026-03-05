// ─────────────────────────────────────────────
// MBARE OS — Shared Types
// Used across: API, bots, dashboard, driver apps
// ─────────────────────────────────────────────

// ─── Enums ────────────────────────────────────

export type OrderStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'PICKING'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'FAILED'

export type PaymentMethod = 'ECOCASH' | 'CASH' | 'CREDIT' | 'ONEMONEY' | 'CARD'

export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REFUNDED'

export type TraderStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_KYC'

export type NgoroStatus = 'OFFLINE' | 'AVAILABLE' | 'ON_DELIVERY'

export type TruckRunStatus = 'SCHEDULED' | 'IN_TRANSIT' | 'ARRIVED' | 'COMPLETE'

export type KycStatus = 'PENDING' | 'VERIFIED' | 'REJECTED'

export type InsuranceClaimStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PAID'

// ─── Core Entities ─────────────────────────────

export interface Trader {
  id: string
  phone: string
  name: string
  businessName: string
  marketZoneId: string
  stallNumber?: string
  kycStatus: KycStatus
  creditLimitUsd: number
  creditUsedUsd: number
  floatBalanceUsd: number
  insuranceActive: boolean
  creditScore: number
  status: TraderStatus
  createdAt: string
  lastOrderAt?: string
}

export interface Product {
  id: string
  name: string
  sku: string
  supplierId: string
  category: string
  unit: string
  packSize: number
  imageUrl?: string
  description?: string
  isActive: boolean
}

export interface HubInventory {
  hubId: string
  productId: string
  product: Product
  qtyAvailable: number
  qtyReserved: number
  retailPriceUsd: number
  lastRestockedAt: string
}

export interface Order {
  id: string
  traderId: string
  trader?: Trader
  hubId: string
  ngoroOperatorId?: string
  status: OrderStatus
  totalUsd: number
  deliveryFeeUsd: number
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  creditUsedUsd: number
  items: OrderItem[]
  createdAt: string
  confirmedAt?: string
  dispatchedAt?: string
  deliveredAt?: string
  deliveryProofUrl?: string
  notes?: string
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  product?: Product
  qty: number
  unitPriceUsd: number
  subtotalUsd: number
}

export interface NgoroOperator {
  id: string
  phone: string
  name: string
  hubId: string
  status: NgoroStatus
  totalDeliveries: number
  rating: number
  currentLat?: number
  currentLng?: number
  lastSeenAt?: string
}

export interface Hub {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  managerId: string
  status: 'ACTIVE' | 'OFFLINE' | 'MAINTENANCE'
  operatingHours: string
}

export interface MarketZone {
  id: string
  name: string
  city: string
  hubId: string
  deliveryFeeUsd: number
  minOrderUsd: number
  etaMinutes: number
}

// ─── API Request/Response Shapes ──────────────

export interface RegisterTraderRequest {
  phone: string
  name: string
  businessName: string
  marketZoneId: string
  stallNumber?: string
}

export interface CreateOrderRequest {
  traderId: string
  hubId: string
  items: Array<{ productId: string; qty: number }>
  paymentMethod: PaymentMethod
  notes?: string
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// ─── USSD Session State ────────────────────────

export type UssdState =
  | 'MAIN_MENU'
  | 'BROWSE_CATEGORY'
  | 'BROWSE_PRODUCTS'
  | 'CART_REVIEW'
  | 'PAYMENT_SELECT'
  | 'AWAITING_ECOCASH'
  | 'ORDER_CONFIRMED'
  | 'TRACK_ORDER'
  | 'MY_ACCOUNT'
  | 'REGISTER_NAME'
  | 'REGISTER_BUSINESS'
  | 'REGISTER_ZONE'

export interface UssdSession {
  state: UssdState
  phone: string
  cart: Array<{ productId: string; qty: number; name: string; priceUsd: number }>
  selectedCategory?: string
  traderId?: string
  pendingOrderId?: string
  registrationData?: Partial<RegisterTraderRequest>
}

// ─── WhatsApp Session State ────────────────────

export type WhatsAppState =
  | 'IDLE'
  | 'ORDERING_CATEGORY'
  | 'ORDERING_PRODUCTS'
  | 'ORDERING_CART'
  | 'ORDERING_PAYMENT'
  | 'AWAITING_ECOCASH'
  | 'TRACKING'
  | 'ACCOUNT'
  | 'REGISTERING'

export interface WhatsAppSession {
  state: WhatsAppState
  phone: string
  traderId?: string
  cart: Array<{ productId: string; qty: number; name: string; priceUsd: number }>
  selectedCategory?: string
  pendingOrderId?: string
  registrationData?: { name?: string; businessName?: string }
  lastMessageAt: string
}

// ─── Credit Engine ─────────────────────────────

export interface CreditScore {
  traderId: string
  score: number
  components: {
    transactionFrequency: number
    orderVolume: number
    repaymentHistory: number
    tenure: number
    floatSavings: number
  }
  creditLimitRecommendedUsd: number
  calculatedAt: string
}

// ─── Webhook Payloads ──────────────────────────

export interface AtUssdPayload {
  sessionId: string
  serviceCode: string
  phoneNumber: string
  text: string
  networkCode?: string
}

export interface EcocashCallbackPayload {
  transactionId: string
  merchantCode: string
  orderReference: string
  amount: number
  currency: string
  status: 'SUCCESS' | 'FAILED' | 'PENDING'
  phone: string
  timestamp: string
}
