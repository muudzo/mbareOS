import { getDashboardStats } from '@/lib/api'
import { StatCard } from '@/components/StatCard'
import { StatusBadge } from '@/components/StatusBadge'
import { GmvChart } from '@/components/charts/GmvChart'
import { OrderStatusChart } from '@/components/charts/OrderStatusChart'

export const revalidate = 30

export default async function DashboardPage() {
  const stats = await getDashboardStats()

  return (
    <div className="space-y-6">

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="GMV Today"
          value={`$${stats.todayGmvUsd.toLocaleString('en', { minimumFractionDigits: 2 })}`}
          accent="orange"
          trend="up"
          trendLabel="vs yesterday"
        />
        <StatCard
          label="Orders Today"
          value={stats.todayOrders}
          sub={`${stats.pendingOrders} pending`}
          accent="blue"
        />
        <StatCard
          label="Delivered"
          value={stats.deliveredToday}
          sub={`Avg ${stats.avgDeliveryMinutes}min`}
          accent="green"
          trend="up"
          trendLabel="on time"
        />
        <StatCard
          label="Active Riders"
          value={stats.activeRiders}
          sub={stats.lowStockCount > 0 ? `${stats.lowStockCount} low stock` : 'Stock OK'}
          accent={stats.lowStockCount > 0 ? 'red' : 'default'}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">GMV — Last 7 Days</h2>
            <span className="text-xs text-gray-400">USD</span>
          </div>
          <GmvChart data={stats.weeklyGmv} />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-gray-900">Orders by Status</h2>
          <OrderStatusChart data={stats.ordersByStatus} />
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Top products */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-gray-900">Top Products Today</h2>
          <div className="space-y-3">
            {stats.topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-400">{p.qty} units sold</p>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  ${p.revenue.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Quick actions */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-gray-900">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <a href="/orders?status=CONFIRMED" className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-gray-200 p-4 text-center hover:border-brand-300 hover:bg-brand-50 transition-colors">
              <span className="text-2xl font-bold text-brand-600">{stats.pendingOrders}</span>
              <span className="text-xs font-medium text-gray-600">Unassigned Orders</span>
            </a>
            <a href="/riders?filter=available" className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-gray-200 p-4 text-center hover:border-green-300 hover:bg-green-50 transition-colors">
              <span className="text-2xl font-bold text-green-600">{stats.activeRiders}</span>
              <span className="text-xs font-medium text-gray-600">Riders Available</span>
            </a>
            <a href="/inventory?filter=low" className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-gray-200 p-4 text-center hover:border-red-300 hover:bg-red-50 transition-colors">
              <span className="text-2xl font-bold text-red-500">{stats.lowStockCount}</span>
              <span className="text-xs font-medium text-gray-600">Low Stock Alerts</span>
            </a>
            <a href="/analytics" className="flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-gray-200 p-4 text-center hover:border-blue-300 hover:bg-blue-50 transition-colors">
              <span className="text-2xl font-bold text-blue-600">{stats.avgDeliveryMinutes}m</span>
              <span className="text-xs font-medium text-gray-600">Avg Delivery Time</span>
            </a>
          </div>
        </div>

      </div>
    </div>
  )
}
