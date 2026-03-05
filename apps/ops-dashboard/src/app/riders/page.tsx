import { getRiders } from '@/lib/api'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

export const revalidate = 15

export default async function RidersPage() {
  const riders = await getRiders()

  const counts = {
    total:      riders.length,
    available:  riders.filter((r) => r.status === 'AVAILABLE').length,
    onDelivery: riders.filter((r) => r.status === 'ON_DELIVERY').length,
    offline:    riders.filter((r) => r.status === 'OFFLINE').length,
  }

  const todayTotal = riders.reduce((s, r) => s + r.todayDeliveries, 0)
  const todayPayout = riders.reduce((s, r) => s + r.todayEarningsUsd, 0)

  return (
    <div className="space-y-6">

      {/* Fleet summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Fleet',   value: counts.total,      color: 'text-gray-900' },
          { label: 'Available',     value: counts.available,  color: 'text-green-600' },
          { label: 'On Delivery',   value: counts.onDelivery, color: 'text-orange-600' },
          { label: 'Offline',       value: counts.offline,    color: 'text-gray-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
            <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Today's performance bar */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-gray-900">Today's Fleet Performance</h2>
        <div className="flex items-center gap-8">
          <div>
            <p className="text-xs text-gray-400">Total Deliveries</p>
            <p className="text-2xl font-bold text-gray-900">{todayTotal}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Total Payout Owed</p>
            <p className="text-2xl font-bold text-gray-900">${todayPayout.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Avg per Rider</p>
            <p className="text-2xl font-bold text-gray-900">
              {riders.length > 0 ? (todayTotal / riders.length).toFixed(1) : '0'}
            </p>
          </div>
        </div>

        {/* Per-rider bar */}
        <div className="mt-4 space-y-3">
          {riders
            .filter((r) => r.todayDeliveries > 0)
            .sort((a, b) => b.todayDeliveries - a.todayDeliveries)
            .map((rider) => (
              <div key={rider.id} className="flex items-center gap-3">
                <span className="w-28 truncate text-sm text-gray-700">{rider.name}</span>
                <div className="flex-1 rounded-full bg-gray-100 h-2">
                  <div
                    className="h-2 rounded-full bg-brand-500"
                    style={{ width: `${Math.min(100, (rider.todayDeliveries / 12) * 100)}%` }}
                  />
                </div>
                <span className="w-8 text-right text-xs font-medium text-gray-600">
                  {rider.todayDeliveries}
                </span>
                <span className="w-14 text-right text-xs text-gray-400">
                  ${rider.todayEarningsUsd.toFixed(2)}
                </span>
              </div>
            ))}
        </div>
      </div>

      {/* Rider cards grid */}
      <div>
        <h2 className="mb-4 text-sm font-semibold text-gray-900">Fleet Status</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {riders.map((rider) => (
            <RiderCard key={rider.id} rider={rider} />
          ))}
        </div>
      </div>

    </div>
  )
}

function RiderCard({ rider }: {
  rider: {
    id: string
    name: string
    phone: string
    status: string
    todayDeliveries: number
    todayEarningsUsd: number
    activeOrderTrader: string | null
    rating: number
    lastSeenAt: string | null
  }
}) {
  const statusDot: Record<string, string> = {
    AVAILABLE:   'bg-green-500',
    ON_DELIVERY: 'bg-orange-500',
    OFFLINE:     'bg-gray-300',
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">
            {rider.name.charAt(0)}
            <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${statusDot[rider.status] ?? 'bg-gray-300'}`} />
          </div>
          <div>
            <p className="font-medium text-gray-900">{rider.name}</p>
            <p className="text-xs text-gray-400">{rider.phone}</p>
          </div>
        </div>
        <StatusBadge status={rider.status} />
      </div>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3">
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">{rider.todayDeliveries}</p>
          <p className="text-xs text-gray-400">Today</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">${rider.todayEarningsUsd.toFixed(0)}</p>
          <p className="text-xs text-gray-400">Earned</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">{rider.rating}</p>
          <p className="text-xs text-gray-400">Rating</p>
        </div>
      </div>

      {/* Active order or last seen */}
      {rider.activeOrderTrader ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-orange-50 px-3 py-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
          </span>
          <p className="text-xs text-orange-700">
            Delivering to <strong>{rider.activeOrderTrader}</strong>
          </p>
        </div>
      ) : rider.lastSeenAt ? (
        <p className="mt-3 text-xs text-gray-400">
          Last seen {formatDistanceToNow(new Date(rider.lastSeenAt), { addSuffix: true })}
        </p>
      ) : null}

      {/* Actions */}
      <div className="mt-3 flex gap-2">
        <a
          href={`tel:${rider.phone}`}
          className="flex-1 rounded-lg border border-gray-200 py-1.5 text-center text-xs font-medium text-gray-600 hover:bg-gray-50"
        >
          Call
        </a>
        {rider.status === 'AVAILABLE' && (
          <button className="flex-1 rounded-lg bg-brand-500 py-1.5 text-center text-xs font-medium text-white hover:bg-brand-600">
            Assign Order
          </button>
        )}
      </div>
    </div>
  )
}
