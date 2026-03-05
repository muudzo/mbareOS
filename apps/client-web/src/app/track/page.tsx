// Order tracking page — works without JS (server-rendered)

export const revalidate = 10

const STEPS = [
  { key: 'CONFIRMED',  label: 'Order confirmed',        sub: 'Your order is being prepared at the hub' },
  { key: 'PICKING',    label: 'Picking your items',     sub: 'Hub staff are collecting your goods' },
  { key: 'IN_TRANSIT', label: 'Ngoro on the way!',      sub: 'Your Ngoro operator is heading to your stall' },
  { key: 'DELIVERED',  label: 'Delivered',              sub: 'Your goods have arrived at your stall' },
]

// Demo order — in production: look up by trader phone cookie
const DEMO_ORDER = {
  id: 'order-mock-002',
  shortId: 'MOS-002',
  status: 'IN_TRANSIT' as const,
  totalUsd: 47.00,
  deliveryFeeUsd: 2.00,
  paymentMethod: 'ECOCASH',
  ngoroName: 'Blessing Sibanda',
  ngoroPhone: '+263772000001',
  items: [
    { name: 'Cooking Oil 2L', qty: 4 },
    { name: 'Mazoe Orange 2L', qty: 2 },
    { name: 'Econet Airtime $2', qty: 10 },
  ],
  createdAt: new Date(Date.now() - 35 * 60000).toISOString(),
  estimatedDelivery: '2:00 PM – 4:00 PM',
}

export default function TrackPage() {
  const order = DEMO_ORDER
  const currentStepIdx = STEPS.findIndex((s) => s.key === order.status)

  return (
    <div className="page-content">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3">
        <h1 className="text-base font-bold text-gray-900">Track Order</h1>
        <p className="text-xs text-gray-400">#{order.shortId}</p>
      </div>

      <div className="px-4 mt-4 space-y-4">

        {/* ETA card */}
        <div className="rounded-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-4 text-white">
          <p className="text-xs font-medium opacity-80">Estimated delivery</p>
          <p className="text-xl font-bold mt-1">{order.estimatedDelivery}</p>
          <p className="text-xs mt-1 opacity-80">Ngoro: {order.ngoroName}</p>
        </div>

        {/* Progress steps */}
        <div className="rounded-2xl bg-white border border-gray-100 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-4">Order Progress</h2>
          <div className="space-y-0">
            {STEPS.map((step, i) => {
              const done    = i < currentStepIdx
              const current = i === currentStepIdx
              const pending = i > currentStepIdx
              return (
                <div key={step.key} className="flex gap-3">
                  {/* Icon + line */}
                  <div className="flex flex-col items-center">
                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                      done    ? 'border-green-500 bg-green-500' :
                      current ? 'border-brand-500 bg-brand-50' :
                                'border-gray-200 bg-white'
                    }`}>
                      {done ? (
                        <svg className="h-3.5 w-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/>
                        </svg>
                      ) : current ? (
                        <span className="relative flex h-3 w-3">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75"/>
                          <span className="relative inline-flex h-3 w-3 rounded-full bg-brand-500"/>
                        </span>
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-gray-200"/>
                      )}
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`w-0.5 flex-1 my-1 ${done ? 'bg-green-400' : 'bg-gray-100'}`} style={{ minHeight: 20 }}/>
                    )}
                  </div>
                  {/* Content */}
                  <div className="pb-4">
                    <p className={`text-sm font-semibold ${pending ? 'text-gray-300' : 'text-gray-900'}`}>
                      {step.label}
                    </p>
                    <p className={`text-xs mt-0.5 ${pending ? 'text-gray-200' : 'text-gray-400'}`}>
                      {step.sub}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Order summary */}
        <div className="rounded-2xl bg-white border border-gray-100 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">Order Summary</h2>
          <div className="space-y-2">
            {order.items.map((item) => (
              <div key={item.name} className="flex justify-between text-sm">
                <span className="text-gray-600">{item.qty}× {item.name}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-gray-100 pt-2 font-semibold text-gray-900">
              <span>Total paid</span>
              <span>${(order.totalUsd + order.deliveryFeeUsd).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Ngoro contact */}
        {order.ngoroName && order.status === 'IN_TRANSIT' && (
          <div className="rounded-2xl bg-white border border-gray-100 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Your Ngoro operator</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">{order.ngoroName}</p>
            </div>
            <a
              href={`tel:${order.ngoroPhone}`}
              className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-2 text-sm font-semibold text-white"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
              </svg>
              Call
            </a>
          </div>
        )}

        {/* Support */}
        <div className="rounded-2xl border border-dashed border-gray-200 p-4 text-center">
          <p className="text-xs text-gray-400">Need help with this order?</p>
          <a href="tel:0771000000" className="mt-1 text-sm font-medium text-brand-600">
            Call 0771 000 000
          </a>
        </div>

      </div>
    </div>
  )
}
