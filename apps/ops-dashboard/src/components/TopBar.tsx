'use client'

import { usePathname } from 'next/navigation'

const titles: Record<string, string> = {
  '/':           'Dashboard',
  '/orders':     'Orders',
  '/riders':     'Rider Fleet',
  '/inventory':  'Inventory',
  '/analytics':  'Analytics',
  '/shifts':     'Shift Schedule',
}

export function TopBar() {
  const path = usePathname()
  const title = titles[path] ?? 'MbareOS'
  const now = new Date().toLocaleString('en-ZW', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  return (
    <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-6">
      <h1 className="text-base font-semibold text-gray-900">{title}</h1>
      <div className="flex items-center gap-4">
        <span className="text-xs text-gray-400">{now}</span>
        {/* Live indicator */}
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </span>
          <span className="text-xs font-medium text-green-600">Live</span>
        </div>
      </div>
    </header>
  )
}
