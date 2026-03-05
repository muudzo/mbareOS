'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Line, ComposedChart,
} from 'recharts'

interface Props {
  data: Array<{ day: string; gmv: number; orders: number }>
}

export function GmvChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <ComposedChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
        <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false}
          tickFormatter={(v) => `$${v}`} />
        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#9ca3af' }}
          axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }}
          formatter={(value, name) =>
            name === 'gmv' ? [`$${value}`, 'GMV'] : [value, 'Orders']}
        />
        <Bar yAxisId="left" dataKey="gmv" fill="#fb923c" radius={[4, 4, 0, 0]} />
        <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#3b82f6"
          strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
