'use client'

import { useState } from 'react'
import Link from 'next/link'

interface CartItem {
  productId: string
  name: string
  price: number
  qty: number
}

// In production: cart stored in cookie/localStorage, passed from server
// For now: client-side state demo
const DEMO_CART: CartItem[] = [
  { productId: 'prod-oil-2l',    name: 'Cooking Oil 2L',    price: 5.00,  qty: 4 },
  { productId: 'prod-mazoe',     name: 'Mazoe Orange 2L',   price: 4.00,  qty: 2 },
  { productId: 'prod-airtime-2', name: 'Econet Airtime $2', price: 2.00,  qty: 10 },
]

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>(DEMO_CART)
  const [payMethod, setPayMethod] = useState<string>('ECOCASH')
  const [placing, setPlacing] = useState(false)
  const [placed, setPlaced] = useState(false)

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const delivery = subtotal >= 20 ? 0 : 2
  const total = subtotal + delivery

  const update = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => i.productId === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i)
        .filter((i) => i.qty > 0)
    )
  }

  const placeOrder = async () => {
    setPlacing(true)
    await new Promise((r) => setTimeout(r, 1500)) // simulate API call
    setPlacing(false)
    setPlaced(true)
  }

  if (placed) {
    return (
      <div className="page-content flex flex-col items-center justify-center min-h-screen px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 mb-4">
          <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/>
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900">Order Placed!</h2>
        <p className="mt-2 text-sm text-gray-500">
          Your order <strong>#MOS-ABC123</strong> is confirmed.<br/>
          Ngoro will deliver in ~90 minutes.
        </p>
        <Link href="/track" className="mt-6 w-full max-w-xs rounded-2xl bg-brand-500 py-3 text-center text-sm font-semibold text-white">
          Track My Order
        </Link>
        <Link href="/" className="mt-3 text-sm text-gray-400">
          Back to Shop
        </Link>
      </div>
    )
  }

  return (
    <div className="page-content">
      {/* Header */}
      <div className="sticky top-0 z-40 flex items-center gap-3 bg-white border-b border-gray-100 px-4 py-3">
        <Link href="/" className="p-1 text-gray-400">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
          </svg>
        </Link>
        <h1 className="text-base font-bold text-gray-900">Your Basket</h1>
        <span className="ml-auto text-xs text-gray-400">{cart.length} item{cart.length !== 1 ? 's' : ''}</span>
      </div>

      {cart.length === 0 ? (
        <div className="mt-16 flex flex-col items-center px-6 text-center">
          <p className="text-gray-400">Your basket is empty</p>
          <Link href="/" className="mt-4 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="px-4">
          {/* Items */}
          <div className="mt-4 space-y-3">
            {cart.map((item) => (
              <div key={item.productId} className="flex items-center gap-3 rounded-xl bg-white p-3 border border-gray-100">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-xl">
                  📦
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 leading-tight">{item.name}</p>
                  <p className="text-xs text-gray-400">${item.price.toFixed(2)} each</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => update(item.productId, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-gray-600 text-sm">
                    −
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                  <button onClick={() => update(item.productId, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-white text-sm">
                    +
                  </button>
                </div>
                <span className="w-14 text-right text-sm font-bold text-gray-900">
                  ${(item.price * item.qty).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Delivery fee note */}
          <div className={`mt-3 rounded-xl px-4 py-2.5 text-xs font-medium ${
            delivery === 0 ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'
          }`}>
            {delivery === 0
              ? 'Free delivery on this order!'
              : `Add $${(20 - subtotal).toFixed(2)} more for free delivery`}
          </div>

          {/* Order summary */}
          <div className="mt-4 rounded-xl bg-white border border-gray-100 p-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Delivery</span>
                <span>{delivery === 0 ? <span className="text-green-600">Free</span> : `$${delivery.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between border-t border-gray-100 pt-2 font-bold text-gray-900">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Payment method */}
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400 mb-2">Pay with</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'ECOCASH', label: 'EcoCash',  sub: 'Recommended' },
                { id: 'CASH',    label: 'Cash',     sub: 'On delivery' },
                { id: 'CREDIT',  label: 'Credit',   sub: 'Pay later' },
              ].map(({ id, label, sub }) => (
                <button
                  key={id}
                  onClick={() => setPayMethod(id)}
                  className={`rounded-xl border-2 p-3 text-center transition-colors ${
                    payMethod === id
                      ? 'border-brand-500 bg-brand-50'
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <p className={`text-xs font-bold ${payMethod === id ? 'text-brand-700' : 'text-gray-700'}`}>{label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Place order */}
          <button
            onClick={placeOrder}
            disabled={placing}
            className="mt-4 w-full rounded-2xl bg-brand-500 py-4 text-sm font-bold text-white shadow-sm hover:bg-brand-600 active:scale-[0.98] transition-transform disabled:opacity-70"
          >
            {placing ? 'Placing order...' : `Place Order · $${total.toFixed(2)}`}
          </button>
          <p className="mt-2 text-center text-xs text-gray-400">
            Delivery to your stall in ~90 minutes
          </p>
        </div>
      )}
    </div>
  )
}
