import clsx from 'clsx'

interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  trend?: 'up' | 'down' | 'neutral'
  trendLabel?: string
  accent?: 'default' | 'green' | 'orange' | 'red' | 'blue'
}

const accents = {
  default: 'bg-gray-100 text-gray-600',
  green:   'bg-green-50 text-green-700',
  orange:  'bg-brand-50 text-brand-700',
  red:     'bg-red-50 text-red-700',
  blue:    'bg-blue-50 text-blue-700',
}

export function StatCard({ label, value, sub, trend, trendLabel, accent = 'default' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
      {(sub ?? trendLabel) && (
        <div className="mt-2 flex items-center gap-2">
          {trendLabel && (
            <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', accents[accent])}>
              {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '—'} {trendLabel}
            </span>
          )}
          {sub && <span className="text-xs text-gray-400">{sub}</span>}
        </div>
      )}
    </div>
  )
}
