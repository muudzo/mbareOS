import clsx from 'clsx'

const config: Record<string, { label: string; className: string }> = {
  CONFIRMED:   { label: 'Confirmed',   className: 'bg-blue-50 text-blue-700' },
  PICKING:     { label: 'Picking',     className: 'bg-yellow-50 text-yellow-700' },
  IN_TRANSIT:  { label: 'In Transit',  className: 'bg-orange-50 text-orange-700' },
  DELIVERED:   { label: 'Delivered',   className: 'bg-green-50 text-green-700' },
  CANCELLED:   { label: 'Cancelled',   className: 'bg-gray-100 text-gray-500' },
  FAILED:      { label: 'Failed',      className: 'bg-red-50 text-red-700' },
  // Rider statuses
  AVAILABLE:   { label: 'Available',   className: 'bg-green-50 text-green-700' },
  ON_DELIVERY: { label: 'On Delivery', className: 'bg-orange-50 text-orange-700' },
  OFFLINE:     { label: 'Offline',     className: 'bg-gray-100 text-gray-500' },
  // Payment
  PENDING:     { label: 'Pending',     className: 'bg-yellow-50 text-yellow-700' },
  // Stock
  LOW:         { label: 'Low Stock',   className: 'bg-red-50 text-red-700' },
  OK:          { label: 'In Stock',    className: 'bg-green-50 text-green-700' },
  // Payment methods
  ECOCASH:     { label: 'EcoCash',     className: 'bg-green-50 text-green-700' },
  CASH:        { label: 'Cash',        className: 'bg-gray-100 text-gray-700' },
  CREDIT:      { label: 'Credit',      className: 'bg-purple-50 text-purple-700' },
}

export function StatusBadge({ status }: { status: string }) {
  const c = config[status] ?? { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', c.className)}>
      {c.label}
    </span>
  )
}
