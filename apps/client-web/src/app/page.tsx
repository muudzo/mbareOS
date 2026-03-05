// Home / Browse page — mobile-first, server-rendered for low-data devices

const BASE = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3000'
const HUB_ID = 'hub-mbare-c'

interface Category { id: string; name: string; slug: string }
interface InventoryItem {
  qtyAvailable: number
  retailPriceUsd: number
  product: { id: string; name: string; unit: string; category: { name: string; slug: string } }
}

async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${BASE}/api/v1/products/categories?hubId=${HUB_ID}`, { next: { revalidate: 300 } })
    const json = (await res.json()) as { data: Category[] }
    return json.data ?? []
  } catch { return [] }
}

async function getProducts(category?: string): Promise<InventoryItem[]> {
  try {
    const q = category ? `&category=${category}` : ''
    const res = await fetch(`${BASE}/api/v1/products?hubId=${HUB_ID}${q}`, { next: { revalidate: 60 } })
    const json = (await res.json()) as { data: InventoryItem[] }
    return json.data ?? []
  } catch { return mockProducts() }
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: { category?: string }
}) {
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts(searchParams.category),
  ])

  return (
    <div className="page-content">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b border-gray-100 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">MbareOS</h1>
            <p className="text-xs text-gray-400">Mbare Zone C · Delivery in ~90min</p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-white text-xs font-bold">
            M
          </div>
        </div>
      </div>

      {/* Hero banner */}
      <div className="mx-4 mt-4 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-4 text-white">
        <p className="text-xs font-medium opacity-80">Today only</p>
        <p className="mt-1 text-lg font-bold">Free delivery on orders over $20</p>
        <p className="mt-1 text-xs opacity-80">Use code: MBARE1 at checkout</p>
      </div>

      {/* Category pills */}
      <div className="mt-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none">
        <a
          href="/"
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium ${
            !searchParams.category
              ? 'bg-brand-500 text-white'
              : 'bg-white border border-gray-200 text-gray-600'
          }`}
        >
          All
        </a>
        {categories.map((cat) => (
          <a
            key={cat.id}
            href={`/?category=${cat.slug}`}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium ${
              searchParams.category === cat.slug
                ? 'bg-brand-500 text-white'
                : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            {cat.name}
          </a>
        ))}
      </div>

      {/* Product grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 px-4">
        {products.map((item) => (
          <ProductCard key={item.product.id} item={item} />
        ))}
      </div>

      {products.length === 0 && (
        <div className="mt-12 text-center px-4">
          <p className="text-gray-400 text-sm">No products available right now.</p>
          <p className="text-gray-300 text-xs mt-1">Try again later or call 0771 000 000</p>
        </div>
      )}
    </div>
  )
}

function ProductCard({ item }: { item: InventoryItem }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
      {/* Product image placeholder */}
      <div className="aspect-square rounded-lg bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center mb-2">
        <span className="text-2xl">{categoryEmoji(item.product.category.slug)}</span>
      </div>
      <p className="text-xs font-semibold text-gray-900 leading-tight">{item.product.name}</p>
      <p className="mt-0.5 text-xs text-gray-400">per {item.product.unit}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-sm font-bold text-gray-900">
          ${item.retailPriceUsd.toFixed(2)}
        </span>
        <AddToCartButton productId={item.product.id} name={item.product.name} price={item.retailPriceUsd} />
      </div>
    </div>
  )
}

function AddToCartButton({ productId, name, price }: {
  productId: string
  name: string
  price: number
}) {
  return (
    <form action="/api/cart/add" method="POST">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="name" value={name} />
      <input type="hidden" name="price" value={price} />
      <button
        type="submit"
        className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-white shadow-sm hover:bg-brand-600 active:scale-95 transition-transform"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"/>
        </svg>
      </button>
    </form>
  )
}

function categoryEmoji(slug: string): string {
  const map: Record<string, string> = {
    'cooking-oil': '🫙',
    'beverages':   '🧃',
    'airtime':     '📱',
    'grain':       '🌽',
  }
  return map[slug] ?? '📦'
}

function mockProducts(): InventoryItem[] {
  return [
    { qtyAvailable: 142, retailPriceUsd: 5.00, product: { id: 'prod-oil-2l', name: 'Cooking Oil 2L', unit: 'bottle', category: { name: 'Cooking Oil', slug: 'cooking-oil' } } },
    { qtyAvailable: 88,  retailPriceUsd: 4.00, product: { id: 'prod-mazoe', name: 'Mazoe Orange 2L', unit: 'bottle', category: { name: 'Beverages', slug: 'beverages' } } },
    { qtyAvailable: 360, retailPriceUsd: 2.00, product: { id: 'prod-airtime-2', name: 'Econet Airtime $2', unit: 'voucher', category: { name: 'Airtime', slug: 'airtime' } } },
    { qtyAvailable: 65,  retailPriceUsd: 8.50, product: { id: 'prod-meal', name: 'Roller Meal 10kg', unit: 'bag', category: { name: 'Grain', slug: 'grain' } } },
    { qtyAvailable: 14,  retailPriceUsd: 11.00, product: { id: 'prod-oil-5l', name: 'Cooking Oil 5L', unit: 'bottle', category: { name: 'Cooking Oil', slug: 'cooking-oil' } } },
    { qtyAvailable: 24,  retailPriceUsd: 0.90, product: { id: 'prod-bread', name: 'Lobels Bread 700g', unit: 'loaf', category: { name: 'Grain', slug: 'grain' } } },
  ]
}
