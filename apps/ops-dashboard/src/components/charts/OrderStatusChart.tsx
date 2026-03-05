'use client'

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const COLORS: Record<string, string> = {
  DELIVERED:  '#22c55e',
  IN_TRANSIT: '#f97316',
  PICKING:    '#eab308',
  CONFIRMED:  '#3b82f6',
  CANCELLED:  '#d1d5db',
  FAILED:     '#ef4444',
}

interface Props {
  data: Array<{ status: string; count: number }>
}

export function OrderStatusChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          dataKey="count"
          nameKey="status"
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
        >
          {data.map((entry) => (
            <Cell key={entry.status} fill={COLORS[entry.status] ?? '#9ca3af'} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }}
          formatter={(value, name) => [value, String(name).replace('_', ' ')]}
        />
        <Legend
          iconSize={8}
          iconType="circle"
          formatter={(value) => (
            <span style={{ fontSize: 11, color: '#6b7280' }}>
              {String(value).replace('_', ' ')}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
