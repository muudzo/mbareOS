import { getInventory } from '@/lib/api'
import { StatusBadge } from '@/components/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

export const revalidate = 60

export default async function InventoryPage() {
  const items = await getInventory('hub-mbare-c')
  const low = items.filter((i) => i.isLow)
  const categories = [...new Set(items.map((i) => i.category))]

  return (
    <div className="space-y-5">

      {/* Low stock alert */}
      {low.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">
            {low.length} item{low.length > 1 ? 's' : ''} below reorder threshold
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {low.map((i) => (
              <span key={i.productId} className="rounded-full bg-red-100 px-3 py-0.5 text-xs font-medium text-red-700">
                {i.productName} — {i.qtyAvailable} left
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Stock table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <h2 className="text-sm font-semibold text-gray-900">
            Hub Inventory — Mbare Zone C
          </h2>
          <button className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600">
            + Receive Stock
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Product</th>
                <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Category</th>
                <th className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Available</th>
                <th className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Reserved</th>
                <th className="px-5 py-3 text-right text-xs font-medium uppercase tracking-wide text-gray-400">Price</th>
                <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Status</th>
                <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Restocked</th>
                <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item) => (
                <tr key={item.productId} className={`hover:bg-gray-50 ${item.isLow ? 'bg-red-50/30' : ''}`}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-gray-900">{item.productName}</p>
                    <p className="text-xs text-gray-400">{item.sku}</p>
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-500">{item.category}</td>
                  <td className="px-5 py-3 text-right">
                    <span className={`text-base font-bold ${item.isLow ? 'text-red-600' : 'text-gray-900'}`}>
                      {item.qtyAvailable}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right text-sm text-gray-400">{item.qtyReserved}</td>
                  <td className="px-5 py-3 text-right text-sm font-medium text-gray-900">
                    ${item.retailPriceUsd.toFixed(2)}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={item.isLow ? 'LOW' : 'OK'} />
                  </td>
                  <td className="px-5 py-3 text-xs text-gray-400">
                    {formatDistanceToNow(new Date(item.lastRestockedAt), { addSuffix: true })}
                  </td>
                  <td className="px-5 py-3">
                    <button className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50">
                      Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
