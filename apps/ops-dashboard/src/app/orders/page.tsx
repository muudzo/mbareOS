'use client'

import { useEffect, useState, useTransition } from 'react'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

interface OpsOrder {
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

interface Rider {
  id: string
  name: string
  status: string
}

const API_BASE = process.env['NEXT_PUBLIC_API_BASE_URL'] ?? 'http://localhost:3000'

async function fetchOrders(): Promise<OpsOrder[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/ops/orders`, { cache: 'no-store' })
    if (!res.ok) return []
    const json = await res.json()
    return json.success ? json.data : []
  } catch {
    return []
  }
}

async function fetchRiders(): Promise<Rider[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/ops/riders`, { cache: 'no-store' })
    if (!res.ok) return []
    const json = await res.json()
    return json.success ? json.data : []
  } catch {
    return []
  }
}

async function assignRider(orderId: string, riderId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/ops/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, riderId }),
    })
    const json = await res.json()
    return json
  } catch {
    return { success: false, error: 'Network error' }
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OpsOrder[]>([])
  const [riders, setRiders] = useState<Rider[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const [o, r] = await Promise.all([fetchOrders(), fetchRiders()])
    setOrders(o)
    setRiders(r)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const available = riders.filter((r) => r.status === 'AVAILABLE')

  const counts = {
    all:       orders.length,
    pending:   orders.filter((o) => o.status === 'CONFIRMED').length,
    picking:   orders.filter((o) => o.status === 'PICKING').length,
    inTransit: orders.filter((o) => o.status === 'IN_TRANSIT').length,
    delivered: orders.filter((o) => o.status === 'DELIVERED').length,
  }

  const handleAssign = async (orderId: string, riderId: string) => {
    if (!riderId) return
    const result = await assignRider(orderId, riderId)
    if (result.success) {
      // Reload data to reflect the assignment
      await load()
    } else {
      alert(result.error ?? 'Failed to assign rider')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand-500" />
      </div>
    )
  }

  return (
    <div className="space-y-5">

      {/* Status filter tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {([
          ['all',       'All',         counts.all],
          ['CONFIRMED', 'Unassigned',  counts.pending],
          ['PICKING',   'Picking',     counts.picking],
          ['IN_TRANSIT','In Transit',  counts.inTransit],
          ['DELIVERED', 'Delivered',   counts.delivered],
        ] as const).map(([status, label, count]) => (
          <button
            key={status}
            className="flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            {label}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs">{count}</span>
          </button>
        ))}
      </div>

      {/* Available riders banner */}
      {available.length > 0 && counts.pending > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
          <span className="flex h-2 w-2 rounded-full bg-green-500" />
          <p className="text-sm text-green-800">
            <strong>{available.length} rider{available.length > 1 ? 's' : ''} available</strong> —{' '}
            {available.map((r) => r.name).join(', ')} ready to dispatch
          </p>
        </div>
      )}

      {/* Orders table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Order</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Trader</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Items</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Total</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Payment</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Rider</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">
                    MOS-{order.id.slice(-6).toUpperCase()}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{order.traderName}</p>
                    <p className="text-xs text-gray-400">Stall {order.stallNumber}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{order.itemCount} items</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    ${(order.totalUsd + order.deliveryFeeUsd).toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.paymentMethod} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {order.ngoroName ?? (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                  </td>
                  <td className="px-4 py-3">
                    {order.status === 'CONFIRMED' && (
                      <AssignButton
                        orderId={order.id}
                        riders={available}
                        onAssign={handleAssign}
                      />
                    )}
                    {order.status === 'PICKING' && (
                      <span className="text-xs font-medium text-yellow-600">Preparing...</span>
                    )}
                    {order.status === 'IN_TRANSIT' && (
                      <span className="text-xs font-medium text-orange-600">En route</span>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-gray-400">
                    No orders found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function AssignButton({
  orderId,
  riders,
  onAssign,
}: {
  orderId: string
  riders: Array<{ id: string; name: string }>
  onAssign: (orderId: string, riderId: string) => Promise<void>
}) {
  const [riderId, setRiderId] = useState('')
  const [isPending, startTransition] = useTransition()

  if (riders.length === 0) {
    return <span className="text-xs text-gray-400">No riders</span>
  }

  return (
    <div className="flex items-center gap-1">
      <select
        value={riderId}
        onChange={(e) => setRiderId(e.target.value)}
        disabled={isPending}
        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 focus:border-brand-400 focus:outline-none disabled:opacity-50"
      >
        <option value="">Assign...</option>
        {riders.map((r) => (
          <option key={r.id} value={r.id}>{r.name}</option>
        ))}
      </select>
      <button
        disabled={!riderId || isPending}
        onClick={() => {
          startTransition(async () => {
            await onAssign(orderId, riderId)
          })
        }}
        className="rounded bg-brand-500 px-2 py-1 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50"
      >
        {isPending ? '...' : 'Go'}
      </button>
    </div>
  )
}
