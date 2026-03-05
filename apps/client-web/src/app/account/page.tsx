// Trader account page — credit score, insurance, order history

export const revalidate = 60

// Demo data — in production: fetch from API using trader phone from cookie
const DEMO_TRADER = {
  name: 'Tendai Moyo',
  businessName: "Tendai's Tuckshop",
  phone: '+263771000001',
  stallNumber: 'C-42',
  zone: 'Mbare Zone C',
  creditLimitUsd: 25,
  creditUsedUsd: 10,
  floatBalanceUsd: 5.00,
  insuranceActive: false,
  creditScore: 62,
  ordersCount: 7,
  memberSince: '2025-01-15',
}

const DEMO_ORDERS = [
  { id: 'order-001', shortId: 'MOS-001', status: 'DELIVERED',  totalUsd: 45.00, date: '2025-03-04', items: 3 },
  { id: 'order-002', shortId: 'MOS-002', status: 'IN_TRANSIT', totalUsd: 49.00, date: '2025-03-05', items: 4 },
  { id: 'order-003', shortId: 'MOS-003', status: 'DELIVERED',  totalUsd: 38.00, date: '2025-03-01', items: 2 },
]

const STATUS_COLOR: Record<string, string> = {
  DELIVERED:   'text-green-600',
  IN_TRANSIT:  'text-orange-600',
  CONFIRMED:   'text-blue-600',
  CANCELLED:   'text-gray-400',
}

export default function AccountPage() {
  const t = DEMO_TRADER
  const creditAvailable = t.creditLimitUsd - t.creditUsedUsd
  const scoreColor =
    t.creditScore >= 76 ? 'text-green-600' :
    t.creditScore >= 61 ? 'text-brand-600' :
    t.creditScore >= 41 ? 'text-yellow-600' : 'text-gray-400'

  return (
    <div className="page-content">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3">
        <h1 className="text-base font-bold text-gray-900">My Account</h1>
      </div>

      <div className="px-4 mt-4 space-y-4">

        {/* Profile card */}
        <div className="rounded-2xl bg-gradient-to-r from-gray-900 to-gray-700 p-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-xl font-bold">
              {t.name.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-white">{t.name}</p>
              <p className="text-xs opacity-70">{t.businessName}</p>
              <p className="text-xs opacity-50 mt-0.5">Stall {t.stallNumber} · {t.zone}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-xs opacity-60">Total Orders</p>
              <p className="text-xl font-bold">{t.ordersCount}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-xs opacity-60">Member Since</p>
              <p className="text-xl font-bold">Jan '25</p>
            </div>
          </div>
        </div>

        {/* Credit & float */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white border border-gray-100 p-4">
            <p className="text-xs text-gray-400">Credit Available</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">${creditAvailable.toFixed(2)}</p>
            <p className="text-xs text-gray-400 mt-1">of ${t.creditLimitUsd} limit</p>
            <div className="mt-2 h-1.5 w-full rounded-full bg-gray-100">
              <div
                className="h-1.5 rounded-full bg-brand-500"
                style={{ width: `${t.creditLimitUsd > 0 ? (creditAvailable / t.creditLimitUsd) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-gray-100 p-4">
            <p className="text-xs text-gray-400">Float Savings</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">${t.floatBalanceUsd.toFixed(2)}</p>
            <p className="text-xs text-green-600 mt-1">2% monthly interest</p>
            <button className="mt-2 w-full rounded-lg bg-gray-50 py-1 text-xs font-medium text-gray-600">
              Deposit
            </button>
          </div>
        </div>

        {/* Credit score */}
        <div className="rounded-2xl bg-white border border-gray-100 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">Credit Score</h2>
            <span className={`text-2xl font-bold ${scoreColor}`}>{t.creditScore}/100</span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-gray-100">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-yellow-400 to-green-500"
              style={{ width: `${t.creditScore}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Order more regularly and repay on time to increase your limit.
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'Orders',  score: 15, max: 25 },
              { label: 'Volume',  score: 18, max: 25 },
              { label: 'Repay',   score: 20, max: 30 },
              { label: 'Tenure',  score: 9,  max: 10 },
            ].map(({ label, score, max }) => (
              <div key={label}>
                <p className="text-xs font-bold text-gray-900">{score}/{max}</p>
                <p className="text-xs text-gray-400">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Insurance */}
        <div className={`rounded-2xl border p-4 ${
          t.insuranceActive ? 'border-green-200 bg-green-50' : 'border-dashed border-gray-200 bg-gray-50'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">Stock Insurance</p>
              <p className={`text-xs mt-0.5 ${t.insuranceActive ? 'text-green-700' : 'text-gray-400'}`}>
                {t.insuranceActive
                  ? 'Your stock is covered against fire'
                  : 'Place 3 more orders to activate free coverage'}
              </p>
            </div>
            <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
              t.insuranceActive ? 'bg-green-200' : 'bg-gray-200'
            }`}>
              <svg className={`h-4 w-4 ${t.insuranceActive ? 'text-green-700' : 'text-gray-400'}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
              </svg>
            </div>
          </div>
          {!t.insuranceActive && (
            <div className="mt-3 flex gap-1.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`flex-1 h-1.5 rounded-full ${i <= t.ordersCount % 3 ? 'bg-brand-500' : 'bg-gray-200'}`}/>
              ))}
            </div>
          )}
        </div>

        {/* Order history */}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Recent Orders</h2>
          <div className="space-y-2">
            {DEMO_ORDERS.map((order) => (
              <a
                key={order.id}
                href={`/track?orderId=${order.id}`}
                className="flex items-center gap-3 rounded-xl bg-white border border-gray-100 p-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-lg">
                  📦
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">#{order.shortId}</p>
                  <p className="text-xs text-gray-400">{order.items} items · {order.date}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">${order.totalUsd.toFixed(2)}</p>
                  <p className={`text-xs font-medium ${STATUS_COLOR[order.status] ?? 'text-gray-400'}`}>
                    {order.status.replace('_', ' ')}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Sign out */}
        <button className="w-full rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-500">
          Sign Out
        </button>

      </div>
    </div>
  )
}
