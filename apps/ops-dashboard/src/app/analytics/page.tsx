import { getDashboardStats } from '@/lib/api'
import { GmvChart } from '@/components/charts/GmvChart'
import { OrderStatusChart } from '@/components/charts/OrderStatusChart'
import { StatCard } from '@/components/StatCard'

export const revalidate = 60

export default async function AnalyticsPage() {
  const stats = await getDashboardStats()

  const weekGmv   = stats.weeklyGmv.reduce((s, d) => s + d.gmv, 0)
  const weekOrders = stats.weeklyGmv.reduce((s, d) => s + d.orders, 0)
  const avgBasket = weekOrders > 0 ? weekGmv / weekOrders : 0

  return (
    <div className="space-y-6">

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="7-Day GMV"   value={`$${weekGmv.toLocaleString()}`}    accent="orange" trend="up" trendLabel="+12% WoW" />
        <StatCard label="7-Day Orders" value={weekOrders}                         accent="blue"   trend="up" trendLabel="+8% WoW" />
        <StatCard label="Avg Basket"  value={`$${avgBasket.toFixed(2)}`}          accent="green" />
        <StatCard label="Delivery SLA" value={`${stats.avgDeliveryMinutes}min`}   accent="default" sub="target: <60min" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-sm font-semibold text-gray-900">Weekly GMV & Orders</h2>
          <p className="mb-4 text-xs text-gray-400">Bars = USD revenue, Line = order count</p>
          <GmvChart data={stats.weeklyGmv} />
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 text-sm font-semibold text-gray-900">Order Outcomes</h2>
          <p className="mb-4 text-xs text-gray-400">This week's distribution</p>
          <OrderStatusChart data={stats.ordersByStatus} />
        </div>
      </div>

      {/* Product performance table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 px-5 py-3">
          <h2 className="text-sm font-semibold text-gray-900">Product Revenue — Today</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Product</th>
              <th className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Units Sold</th>
              <th className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Revenue</th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Share</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {stats.topProducts.map((p) => {
              const totalRev = stats.topProducts.reduce((s, x) => s + x.revenue, 0)
              const share = totalRev > 0 ? (p.revenue / totalRev) * 100 : 0
              return (
                <tr key={p.name} className="hover:bg-gray-50">
                  <td className="px-5 py-3 font-medium text-gray-900">{p.name}</td>
                  <td className="px-5 py-3 text-right text-gray-600">{p.qty}</td>
                  <td className="px-5 py-3 text-right font-semibold text-gray-900">
                    ${p.revenue.toFixed(2)}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 rounded-full bg-gray-100 h-1.5">
                        <div
                          className="h-1.5 rounded-full bg-brand-500"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-xs text-gray-400">
                        {share.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* RBZ Export panel */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">RBZ RegTech Data Export</h2>
            <p className="mt-1 text-xs text-gray-400">
              Anonymized aggregate data for Central Bank sandbox reporting
            </p>
          </div>
          <div className="flex gap-2">
            <button className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">
              Export CSV
            </button>
            <a
              href="/rbz"
              className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600"
            >
              Open RBZ Dashboard
            </a>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 rounded-lg bg-gray-50 p-4">
          {[
            { label: 'Total Traders',    value: '3' },
            { label: 'Active Traders',   value: '3' },
            { label: 'Credit Disbursed', value: '$25.00' },
            { label: 'Repayment Rate',   value: '100%' },
            { label: 'Float Pool',       value: '$0.00' },
            { label: 'Insurance Active', value: '0' },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-xs text-gray-400">{label}</p>
              <p className="text-sm font-semibold text-gray-900">{value}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
