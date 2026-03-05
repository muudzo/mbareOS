# MBARE OS — Build Summary
# What Has Been Built + How to Run Everything

---

## WHAT IS MBARE OS

A B2B Supply Chain Operating System for Zimbabwe's informal sector.
Traders at markets like Mbare order goods via WhatsApp or USSD.
Goods are delivered by Ngoro (pushcart) operators from micro-hubs.
Every transaction builds alternative credit data → unlocking insurance + inventory financing.

---

## APPLICATIONS BUILT

```
┌────────────────────────────────────────────────────────────────────────────┐
│                          MBARE OS MONOREPO                                 │
├──────────────────────────────┬─────────────────────────────────────────────┤
│  TRADER CHANNELS             │  OPERATIONS                                 │
├──────────────────────────────┼─────────────────────────────────────────────┤
│  bots/ussd/                  │  apps/ops-dashboard/                        │
│  USSD bot (*211#)            │  Hub manager + workforce management         │
│  - Order goods               │  - Live dashboard (GMV, orders, riders)     │
│  - Track order               │  - Order queue + Ngoro assignment           │
│  - Account (credit, float)   │  - Rider fleet status + performance         │
│  - Register                  │  - Inventory management                     │
│  - Zero data, any phone      │  - Analytics + RBZ export                   │
│                              │  Port 4000                                  │
│  bots/whatsapp/              ├─────────────────────────────────────────────┤
│  WhatsApp bot                │  services/api/                              │
│  - Conversational order flow │  Fastify monolith API                       │
│  - Interactive buttons/lists │  - Trader, Order, Product, Payment routes   │
│  - EcoCash payment flow      │  - Business logic + DB access               │
│  - Account overview          │  Port 3000                                  │
│                              ├─────────────────────────────────────────────┤
│  apps/client-web/            │  packages/database/                         │
│  PWA for smartphone traders  │  Prisma schema (PostgreSQL)                 │
│  - Browse products           │  - Traders, Orders, Products                │
│  - Shopping cart             │  - Hubs, Ngoros, Truck runs                 │
│  - Order tracking            │  - Credit, Insurance, Float                 │
│  - Account + credit score    │                                             │
│  - Insurance status          │  packages/types/                            │
│  Port 4001                   │  Shared TypeScript interfaces               │
└──────────────────────────────┴─────────────────────────────────────────────┘
```

---

## SCREENS — OPS DASHBOARD (Port 4000)

| Route | What it shows |
|-------|--------------|
| `/` | GMV today, orders, active riders, delivered count. Bar chart (7-day GMV). Pie chart (order status). Top products table. Quick action tiles. |
| `/orders` | Live order queue with status tabs. Inline Ngoro assignment dropdown. Available riders banner. Order details: trader, stall, items, payment method, time. |
| `/riders` | Fleet overview (available / on delivery / offline). Per-rider delivery bar chart. Rider cards: live status dot, today's deliveries, earnings, active order. Call button. |
| `/inventory` | Full stock table per hub. Red highlighting for low stock. Stock level vs reorder threshold. Receive stock button. |
| `/analytics` | 7-day KPIs (GMV, orders, avg basket, delivery SLA). GMV + orders chart. Order outcomes pie. Product revenue table with share bars. RBZ data export panel. |
| `/shifts` | (Scaffold ready — coming in Sprint 4) |

---

## SCREENS — CLIENT WEB PWA (Port 4001)

| Route | What it shows |
|-------|--------------|
| `/` | Browse products grid. Category filter pills. Hero promo banner. Add to cart button per product. Server-rendered for low-data. |
| `/cart` | Basket with qty controls. Delivery fee logic (free over $20). Order summary. 3 payment options (EcoCash, Cash, Credit). Place order button. Confirmation screen. |
| `/track` | Live order progress steps. ETA card. Ngoro operator name + call button. Order summary. Animated step indicators. |
| `/account` | Trader profile card. Credit available + bar. Float savings. Credit score breakdown (4 components). Insurance status + progress. Order history. |

---

## BOT FLOWS

### USSD (*211#)
```
Dial *211#
  1. Order goods → categories → products → qty → cart → payment → confirm
  2. Track order → shows latest order status
  3. My account  → credit, float, insurance
  4. Help        → support number
  0. Exit
```
Zero data required. Works on basic feature phones.
Session state in Redis, 3-minute TTL.

### WhatsApp
```
"Hi" → Welcome + buttons (Order / Track / Account)
"order" → Category list → Product list → Basket → Payment method → EcoCash push
"track" → Latest order status
"account" → Credit, float, insurance summary
```
Interactive buttons (tap, not type). Falls back to text commands.
Session state in Redis, 30-minute TTL.

---

## TECH STACK

| Layer | Technology | Cost/Month |
|-------|-----------|-----------|
| API | Fastify monolith (TypeScript) on Railway | $5–10 |
| Database | Supabase (PostgreSQL + Realtime + Storage) | $25 |
| Cache | Upstash Redis (USSD sessions) | $0 (free tier) |
| USSD | Africa's Talking | ~$10 usage |
| WhatsApp | 360dialog | ~$5–15 usage |
| SMS | Africa's Talking | ~$5 usage |
| Ops Dashboard | Next.js on Vercel | $0 (free tier) |
| Client Web | Next.js on Vercel | $0 (free tier) |
| **Total** | | **~$55–70/month** |

---

## HOW TO RUN LOCALLY

### Prerequisites
```bash
# 1. Copy env file
cp .env.example .env
# Fill in: DATABASE_URL, SUPABASE_URL, SUPABASE_ANON_KEY,
#          UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN,
#          AT_API_KEY, WABA_API_KEY

# 2. Generate Prisma client
pnpm db:generate

# 3. Deploy schema to Supabase
pnpm db:push

# 4. Seed test data (3 traders, 8 products, 1 hub)
pnpm db:seed
```

### Start all services
```bash
pnpm dev
# Starts:
#   API            → http://localhost:3000
#   USSD bot       → http://localhost:3001/ussd
#   WhatsApp bot   → http://localhost:3002/whatsapp
#   Ops Dashboard  → http://localhost:4000
#   Client Web     → http://localhost:4001
```

### Test USSD
```bash
# Install ngrok to expose local port
ngrok http 3001
# Go to: https://simulator.africastalking.com
# Set webhook: https://xxxx.ngrok.io/ussd
# Test phone: +263771000001 (Tendai Moyo — registered trader)
# Test phone: +263771000003 (Farai Ncube — unregistered, will trigger registration)
```

### Test WhatsApp
```bash
ngrok http 3002
# Set webhook in 360dialog: https://xxxx.ngrok.io/whatsapp
# Set verify token: mbareos_verify_2025
# Message your WhatsApp sandbox number: "Hi"
```

### API health check
```bash
curl http://localhost:3000/health
# → { "status": "ok", "db": "ok", "redis": "ok" }
```

---

## FILE STRUCTURE

```
mbareOS/
├── apps/
│   ├── client-web/           # Smartphone trader PWA (Next.js)
│   │   └── src/app/
│   │       ├── page.tsx      # Browse products
│   │       ├── cart/         # Shopping cart + checkout
│   │       ├── track/        # Order tracking
│   │       └── account/      # Trader account + credit score
│   └── ops-dashboard/        # Hub ops + workforce (Next.js)
│       └── src/app/
│           ├── page.tsx      # Live dashboard
│           ├── orders/       # Order queue + dispatch
│           ├── riders/       # Ngoro fleet management
│           ├── inventory/    # Stock management
│           └── analytics/    # KPIs + RBZ export
├── services/
│   └── api/                  # Fastify monolith API
│       └── src/modules/
│           ├── trader/       # Trader CRUD, account
│           ├── order/        # Order lifecycle
│           ├── product/      # Catalog, categories
│           └── payment/      # EcoCash, cash, credit
├── bots/
│   ├── ussd/                 # USSD state machine
│   └── whatsapp/             # WhatsApp bot (360dialog)
└── packages/
    ├── database/             # Prisma schema + seed
    │   └── prisma/
    │       ├── schema.prisma # Full data model
    │       └── seed.ts       # Dev test data
    └── types/                # Shared TypeScript types
```

---

## WHAT'S NEXT (Sprint priorities)

### Sprint 5 — Payments Live
- [ ] EcoCash Merchant API (replace sandbox with live)
- [ ] Paynow integration (ZimSwitch / card fallback)
- [ ] Cash reconciliation flow (Ngoro submits cash at end of shift)

### Sprint 6 — Ngoro Mobile App
- [ ] React Native app (Expo)
- [ ] Offline-first delivery list (WatermelonDB)
- [ ] Delivery proof (photo + trader PIN)
- [ ] Earnings screen

### Sprint 7 — Credit Engine Live
- [ ] Weekly credit score recalculation (pg_cron)
- [ ] Credit disbursement flow
- [ ] Repayment via EcoCash
- [ ] Insurance auto-activation at 3 orders

### Sprint 8 — RBZ Sandbox Application
- [ ] Isolated RBZ dashboard (separate Vercel deploy)
- [ ] Anonymized aggregate data feeds
- [ ] PDF/CSV export in RBZ format
- [ ] Submit sandbox application

---

## PILOT SUCCESS CRITERIA (Month 2)

```
Metric                   Target
─────────────────────────────────────
Traders onboarded        10
Weekly active traders    8+
Orders per trader/week   2+
Delivery success rate    ≥90%
Same-day delivery        ≥80%
Cash reconciliation acc. ≥95%
Repeat order rate        ≥70%
First credit users       3+
Gross margin per basket  ≥8%
```
