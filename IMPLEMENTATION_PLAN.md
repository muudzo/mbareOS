# MBARE OS — Implementation Plan
# Build Order: Fastest Path to Live Pilot

---

## BUILD PHILOSOPHY: VERTICAL SLICES

Do NOT build all services first and connect later.
Build one complete vertical slice at a time:
  Data model → API endpoint → Bot flow → Test with real trader

Order: USSD bot → WhatsApp bot → Ops dashboard → Driver apps → Fintech layer

---

## PREREQUISITES (Do Before Writing Code)

```
Accounts to create NOW:
  [ ] Supabase account → create project "mbareos-dev" (free tier)
  [ ] Africa's Talking account → sandbox mode (free)
  [ ] 360dialog account → WhatsApp sandbox ($0 test)
  [ ] Railway account → for API hosting (free starter)
  [ ] GitHub → create private repo "mbareos"
  [ ] Cloudflare account → for R2 storage + domain (free)

Get these credentials ready before starting:
  - Supabase: DATABASE_URL, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY
  - Africa's Talking: AT_API_KEY, AT_USERNAME, AT_USSD_CODE (sandbox: *384*xxx#)
  - 360dialog: WABA_API_KEY, WABA_PHONE_NUMBER_ID
  - Upstash Redis: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
```

---

## SPRINT 0: MONOREPO SCAFFOLD
### Goal: `pnpm dev` works end-to-end in one command
### Time: 2-3 hours

```
Commands to run:
  mkdir mbareOS && cd mbareOS
  git init
  pnpm init
  pnpm add -Dw turbo typescript @types/node
  npx turbo init
```

### Files to create:

```
mbareOS/
  package.json              (workspace root)
  turbo.json                (pipeline config)
  .env.example              (all env vars documented)
  .gitignore
  docker-compose.yml        (local Supabase + Redis)

  packages/
    database/               (Prisma schema + client)
      package.json
      prisma/
        schema.prisma
    types/                  (shared TypeScript interfaces)
      package.json
      src/index.ts
    config/                 (shared tsconfig, eslint)
      package.json
      tsconfig.base.json

  services/
    api/                    (Fastify monolith)
      package.json
      src/
        index.ts            (server entry point)
        modules/            (domain modules, empty for now)

  bots/
    ussd/                   (USSD state machine)
      package.json
      src/
        index.ts
    whatsapp/               (WhatsApp bot)
      package.json
      src/
        index.ts

  apps/
    ops-dashboard/          (Next.js)
      package.json
```

### Key decisions locked in at scaffold:
- Runtime: Node.js 20 LTS (not Bun — Africa's Talking SDK is Node-only)
- Package manager: pnpm (fast, monorepo-native)
- TypeScript strict mode everywhere
- All services share `packages/types` — change once, typed everywhere

---

## SPRINT 1: DATABASE SCHEMA + API SKELETON
### Goal: Schema deployed to Supabase, API responds to health check
### Time: 3-4 hours

### Step 1: Prisma Schema (packages/database/prisma/schema.prisma)

Priority tables for pilot (not full schema yet — only what Sprint 2 needs):
```
  MarketZone      (Mbare Zone A/B/C)
  Hub             (micro-hub location)
  Trader          (registered traders)
  Product         (catalog)
  HubInventory    (stock per hub)
  Order           (order lifecycle)
  OrderItem       (line items)
  NgoroOperator   (pushcart operators)
```

Commands:
```
cd packages/database
pnpm add prisma @prisma/client
npx prisma init --datasource-provider postgresql
# Set DATABASE_URL to Supabase connection string
npx prisma db push          # deploy schema
npx prisma generate         # generate client
npx prisma db seed          # seed test data
```

### Step 2: Seed Data (packages/database/prisma/seed.ts)
Seed for local dev:
- 1 MarketZone (Mbare Zone C)
- 1 Hub (Mbare Zone C Hub)
- 5 Products (Cooking Oil 2L, Mazoe Orange 2L, Airtime $2, Mealie Meal 10kg, Bread)
- 3 test Traders (with phone numbers you can use in sandbox)
- Stock levels for all products at the hub

### Step 3: Fastify API skeleton (services/api/src/index.ts)
```typescript
// Boot sequence:
// 1. Connect Prisma
// 2. Connect Redis
// 3. Register plugins (cors, compress, helmet)
// 4. Register routes
// 5. Start listening

// Routes at this stage:
GET  /health                    → { status: "ok", db: "ok", redis: "ok" }
GET  /api/v1/products           → list products (for bot to display)
GET  /api/v1/traders/:phone     → trader profile lookup
POST /api/v1/orders             → create order
GET  /api/v1/orders/:id         → order status
POST /api/v1/traders/register   → register new trader
```

Plugins to install:
```
pnpm add fastify @fastify/cors @fastify/compress @fastify/helmet
pnpm add @prisma/client ioredis
pnpm add -D @types/node tsx nodemon
```

---

## SPRINT 2: USSD BOT
### Goal: Trader dials *384*xxx# in Africa's Talking sandbox, places a real order
### Time: 4-6 hours

### How USSD Works (critical to understand before coding)
```
1. Trader dials *211#
2. Africa's Talking sends POST to your webhook URL with:
   { phoneNumber, sessionId, text, serviceCode }
   text = "" (first request) or "1*2*3" (chained responses)
3. Your app responds within 800ms with:
   "CON Menu text here" (continue session)
   "END Thank you" (end session)
4. Redis stores session state keyed by sessionId
```

### USSD State Machine

```
Session states:
  MAIN_MENU         → show main menu
  BROWSE_CATEGORY   → show product categories
  BROWSE_PRODUCTS   → show products in category
  CART_REVIEW       → show cart total + payment options
  PAYMENT_SELECT    → select payment method
  CONFIRM_ORDER     → confirm order
  TRACK_ORDER       → enter order ID / show status
  MY_ACCOUNT        → show balance, credit, insurance
  REPAY_CREDIT      → initiate credit repayment

State stored in Redis:
  key: ussd:session:{sessionId}
  value: { state, phone, cart, step, ... }
  TTL: 180 seconds
```

### Files to build:

```
bots/ussd/src/
  index.ts              (Fastify webhook handler)
  router.ts             (routes sessionId to correct handler)
  session.ts            (Redis session CRUD)
  screens/
    mainMenu.ts         → "Welcome! 1.Order 2.Track 3.Account 4.Help"
    browseCategory.ts   → "1.Oil 2.Drinks 3.Airtime 4.Grain 5.Basket"
    browseProducts.ts   → list products for category, prices
    cartReview.ts       → "Your order: $45. 1.EcoCash 2.Cash 3.Credit"
    paymentSelect.ts    → confirm payment method
    confirmOrder.ts     → create order via API, return order ID
    trackOrder.ts       → look up order status by phone or ID
    myAccount.ts        → show balance, credit limit, insurance status
  helpers/
    format.ts           (truncate to 182 chars, format currency)
    api.ts              (call services/api endpoints)
```

### USSD Screen Design (182 char limit per screen)
```
MAIN MENU:
"MbareOS
1. Order goods
2. Track order
3. My account
4. Help
0. Exit"
(47 chars - safe)

CATEGORIES:
"Choose category:
1. Cooking Oil
2. Drinks (Mazoe/Coke)
3. Airtime & Data
4. Mealie Meal
5. Mixed Basket
0. Back"
(86 chars - safe)

CART REVIEW:
"Your basket: $45.00
4x Oil 2L    $20
2x Mazoe 2L  $8
10x Airtime  $20
---
1.EcoCash 2.Cash 3.Credit
0.Cancel"
(99 chars - safe)
```

### Testing USSD locally:
```
# Use Africa's Talking simulator at:
# https://simulator.africastalking.com

# Run ngrok to expose local port:
ngrok http 3001

# Set webhook URL in AT console to:
https://xxxx.ngrok.io/ussd

# Test dials in simulator:
*384*1234#
```

---

## SPRINT 3: WHATSAPP BOT
### Goal: Trader sends "Hi" on WhatsApp, completes a full order flow
### Time: 4-6 hours

### How 360dialog Works
```
1. Trader sends message to your WhatsApp Business number
2. 360dialog sends POST to your webhook URL with message payload
3. Your app processes message, calls 360dialog REST API to reply
4. For interactive flows: use "buttons" (up to 3) or "list" (up to 10 items)
```

### WhatsApp Conversation Engine Design

```
State machine similar to USSD but:
- State stored in Redis keyed by trader phone
- TTL: 30 minutes (WhatsApp sessions are longer)
- Use interactive buttons where possible (trader taps, doesn't type)
- Fall back to text commands ("1", "yes", "order") for feature phones on WhatsApp Web

Message types to use:
  text         → simple messages, confirmations
  interactive  → buttons (max 3) or list (max 10 rows)
  template     → pre-approved templates for proactive messages
                 (order confirmation, delivery ETA, payment receipt)
```

### Files to build:

```
bots/whatsapp/src/
  index.ts              (Fastify webhook handler + webhook verification)
  session.ts            (Redis session CRUD, 30min TTL)
  router.ts             (route incoming messages to correct handler)
  handlers/
    welcome.ts          → "Welcome to MbareOS! What do you need?"
    orderFlow.ts        → category → product → cart → payment
    trackOrder.ts       → look up order by phone number
    myAccount.ts        → credit balance, insurance status
    support.ts          → escalate to hub manager
  messages/
    templates.ts        → approved message templates
    interactive.ts      → button/list builders
  helpers/
    api.ts              (call services/api)
    360dialog.ts        (send message wrapper)
```

### WhatsApp Flow Design
```
WELCOME:
  Text: "Welcome to MbareOS! What do you need today?"
  Buttons: [Order goods] [Track order] [My account]

ORDER - STEP 1 (categories):
  Text: "What are you ordering?"
  List: [Cooking Oil] [Mazoe/Drinks] [Airtime] [Mealie Meal] [Mixed Basket]

ORDER - STEP 2 (products):
  Text: "Cooking Oil options:"
  List: [2L $5.00] [5L $11.00] [20L $42.00] [Back]

ORDER - CART REVIEW:
  Text: "Your basket:
        4x Cooking Oil 2L  $20.00
        2x Mazoe Orange 2L  $8.00
        ─────────────────────────
        Total: $28.00 + $2 delivery

        How do you want to pay?"
  Buttons: [EcoCash] [Cash on delivery] [Use credit]

ORDER - ECOCASH:
  Text: "Sending EcoCash request to 0771234567...
        Approve on your phone then reply YES"
  [polling webhook for EcoCash confirmation]

ORDER - CONFIRMED:
  Text: "Order #MOS-0892 confirmed!
        Your goods will arrive today 2-4pm
        Track anytime: reply TRACK"
```

### Testing WhatsApp locally:
```
ngrok http 3002
Set webhook in 360dialog console to: https://xxxx.ngrok.io/whatsapp
Test by messaging your WhatsApp sandbox number
```

---

## SPRINT 4: OPS DASHBOARD (Hub Manager View)
### Goal: Hub manager can see all orders, assign to Ngoro, mark delivered
### Time: 5-7 hours

### Pages to build (in priority order):

```
1. /login                   → Supabase auth (email + OTP)

2. /dashboard               → Today's summary
   - Orders received today (count + $value)
   - Orders pending dispatch (urgent queue)
   - Active Ngoro operators (online/busy)
   - Stock alerts (low inventory)

3. /orders                  → Live order queue
   - Table: order ID, trader name, items, total, status, time
   - Filter by status (pending/dispatched/delivered)
   - Click order → assign to Ngoro operator
   - Supabase Realtime subscription (new orders appear live)

4. /inventory               → Stock management
   - Product list with current stock levels
   - Inline edit stock quantity
   - Low stock highlighted in red
   - Receive stock button (truck arrived with new stock)

5. /ngoros                  → Ngoro fleet
   - List of operators + current status
   - Today's deliveries per operator
   - Assign pending orders to operator
```

### Tech for dashboard:
```
pnpm create next-app apps/ops-dashboard -- --typescript --tailwind --app
pnpm add @supabase/supabase-js @supabase/ssr
pnpm add @tanstack/react-table     # for order tables (virtualized)
pnpm add recharts                  # lightweight charts for dashboard
pnpm add date-fns                  # date formatting
```

### Key realtime pattern:
```typescript
// Subscribe to new orders in Supabase
const channel = supabase
  .channel('orders')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'orders'
  }, (payload) => {
    // New order appeared — add to UI without refresh
    addOrderToQueue(payload.new)
  })
  .subscribe()
```

---

## SPRINT 5: DRIVER APPS (Ngoro + Truck)
### Goal: Ngoro operator receives delivery on phone, confirms with photo
### Time: 8-10 hours

### Ngoro App Screens (build in this order):

```
1. Login        → phone + PIN
2. Home         → online/offline toggle, today's stats
3. Queue        → list of orders assigned to me
4. Delivery     → step-by-step: pickup from hub → en route → delivered
                  → delivery proof photo
                  → trader PIN confirmation
5. Earnings     → today/week/month breakdown
```

### Offline-first architecture:
```
Use WatermelonDB (SQLite) for local storage:
  - On shift start: sync today's orders to device
  - During delivery: all state changes written locally first
  - Background sync: push local changes to API when connected
  - Conflict resolution: last-write-wins (deliveries are idempotent)

WatermelonDB tables on device:
  - orders (today's only, purged at end of shift)
  - deliveries (proof photos queued for upload)
  - earnings (running total for today)
```

### Setup:
```
npx create-expo-app apps/ngoro-app --template expo-template-blank-typescript
cd apps/ngoro-app
npx expo install expo-camera expo-location expo-image-picker
pnpm add @nozbe/watermelondb
pnpm add @nozbe/with-observables
npx expo install expo-sqlite
```

### Key GPS optimization:
```typescript
// Only poll every 30 seconds (not default 5s)
// Pause GPS when app is backgrounded for > 2 min
// Stop GPS entirely when order queue is empty
Location.watchPositionAsync({
  accuracy: Location.Accuracy.Balanced,  // not HIGH (saves battery)
  timeInterval: 30000,                   // 30 seconds
  distanceInterval: 50,                  // or every 50 meters
}, updateLocation)
```

---

## SPRINT 6: PAYMENTS (EcoCash Integration)
### Goal: Real EcoCash transaction completes a test order end-to-end
### Time: 4-6 hours

### EcoCash Merchant Push Flow:
```
1. POST /api/v1/payments/ecocash/initiate
   body: { orderId, phone, amount }
   → calls EcoCash API to send push USSD to trader's phone
   → stores pending payment in DB

2. Trader approves on their phone (EcoCash USSD prompt)

3. EcoCash fires webhook to: POST /api/v1/payments/ecocash/callback
   → verify signature
   → update payment status
   → trigger order confirmation
   → send WhatsApp/SMS confirmation to trader

4. GET /api/v1/payments/:orderId/status
   → bot polls this until payment confirmed (max 3 minutes)
```

### Payment service module:
```
services/api/src/modules/payment/
  ecocash.ts          → initiate push, handle webhook
  paynow.ts           → card payment flow (future)
  cash.ts             → cash collection reconciliation
  credit.ts           → credit ledger operations
  routes.ts           → register Fastify routes
```

---

## SPRINT 7: CREDIT ENGINE (Fintech Layer)
### Goal: Score calculated for each trader, credit limit displayed in bot
### Time: 3-4 hours

### Credit Score Calculation:
```typescript
interface CreditComponents {
  transactionFrequency: number  // 0-25: orders in last 30 days
  orderVolume:          number  // 0-25: avg basket value trend
  repaymentHistory:     number  // 0-30: on-time credit repayments
  tenure:               number  // 0-10: months on platform
  floatSavings:         number  // 0-10: maintains savings balance
}

// Run via Supabase pg_cron: every Monday 6am
// SELECT recalculate_credit_scores();
```

### Implement as:
```
services/api/src/modules/fintech/
  creditScore.ts      → score calculation function
  creditLedger.ts     → disbursement + repayment tracking
  insurance.ts        → auto-assign coverage per active trader
  scheduler.ts        → trigger weekly recalculation
```

---

## SPRINT 8: RBZ DASHBOARD
### Goal: Clean data dashboard the RBZ Director can see (for sandbox application)
### Time: 3-4 hours

### Dashboard pages:
```
/rbz/                         → auth wall (invite-only)
/rbz/overview                 → GMV heatmap by zone, trader count, top categories
/rbz/credit                   → aggregate credit book (no individual data)
/rbz/trends                   → weekly/monthly trend lines
/rbz/export                   → download CSV for RBZ reports
```

### Deploy as SEPARATE Next.js app on separate Vercel domain:
- `data.mbareos.co.zw` (not same domain as ops dashboard)
- Reason: Audit trail, isolated access, professional presentation to RBZ
- Read-only access from a dedicated Supabase role (no write permissions)

---

## ENVIRONMENT VARIABLES (.env.example)

```bash
# Database
DATABASE_URL=postgresql://...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_KEY=eyJ...

# Redis
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...

# Africa's Talking (USSD + SMS)
AT_API_KEY=...
AT_USERNAME=sandbox         # change to live when ready
AT_USSD_CODE=*384*1234#     # sandbox code

# WhatsApp (360dialog)
WABA_API_KEY=...
WABA_PHONE_NUMBER_ID=...
WABA_VERIFY_TOKEN=...       # for webhook verification

# EcoCash
ECOCASH_MERCHANT_CODE=...
ECOCASH_MERCHANT_PIN=...
ECOCASH_API_URL=https://...
ECOCASH_WEBHOOK_SECRET=...

# App
NODE_ENV=development
API_PORT=3000
USSD_PORT=3001
WHATSAPP_PORT=3002
JWT_SECRET=...
API_BASE_URL=https://api.mbareos.co.zw
```

---

## TESTING STRATEGY (No Elaborate Test Suite Yet)

For pilot phase, test manually:
```
1. USSD: Africa's Talking simulator (free, online)
2. WhatsApp: your own phone as test trader
3. API: Bruno or Postman collection (commit to repo)
4. Dashboard: Vercel preview deployments
5. EcoCash: Econet merchant sandbox

Write integration tests only when a flow breaks in pilot — test the real bug,
not hypothetical bugs. Ship faster, fix faster.
```

---

## CI/CD SETUP (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]

jobs:
  deploy-api:
    # run prisma migrate, deploy to Railway

  deploy-ussd-bot:
    # deploy to Railway (or Cloudflare Workers if latency issues)

  deploy-whatsapp-bot:
    # deploy to Railway

  deploy-ops-dashboard:
    # Vercel handles this automatically on push
```

---

## WHAT TO BUILD FIRST (Decision Tree)

```
TODAY:
  1. Create all accounts (Supabase, AT, 360dialog)
  2. Scaffold monorepo (run the commands in Sprint 0)
  3. Write Prisma schema, deploy to Supabase, seed test data

THIS WEEK:
  4. Fastify API + health check running on Railway
  5. USSD bot: order flow working in AT simulator
  6. Seed 3 test trader numbers into DB
  7. Place first test order via USSD

NEXT WEEK:
  8. WhatsApp bot: same flow as USSD
  9. Ops dashboard: order queue + assign to Ngoro
  10. First real order from a real trader in Mbare

WEEK 3-4 (with real traders):
  11. Fix everything that breaks with real people
  12. EcoCash live integration
  13. Ngoro app basic version
  14. Daily reconciliation flow
```

---

## CHECKPOINTS (How to Know Each Sprint is Done)

```
Sprint 0: pnpm dev starts all services with no errors
Sprint 1: curl localhost:3000/health returns {"status":"ok"}
Sprint 2: Place order via AT simulator → order appears in DB
Sprint 3: Place order via WhatsApp → order appears in DB
Sprint 4: Hub manager sees order, assigns to Ngoro, marks delivered
Sprint 5: Ngoro app works offline, syncs on reconnect
Sprint 6: EcoCash payment completes → order status updates in DB + WhatsApp confirmation sent
Sprint 7: Trader credit score visible in their USSD account screen
Sprint 8: RBZ dashboard shows live data → ready for demo
```

---

## THINGS THAT WILL BREAK (Prepare For These)

```
1. Africa's Talking USSD response timeout
   → Your webhook must respond in < 800ms
   → Keep DB queries in USSD hot path minimal (use Redis cache)
   → Solution: cache product catalog in Redis, 10min TTL

2. EcoCash webhook arriving before your DB write completes
   → Use idempotency keys on payment records
   → Handle duplicate webhook calls gracefully

3. Ngoro delivers but has no signal to confirm
   → WatermelonDB queues the confirmation locally
   → Syncs within minutes — do NOT show order as undelivered

4. Hub manager using the ops dashboard on mobile (will happen)
   → Make dashboard mobile-responsive from day 1
   → Test on Chrome mobile before handing to hub managers

5. Traders using WhatsApp Web on laptop (not phone)
   → Buttons won't work the same — test text commands too
   → "1", "YES", "TRACK" should all work as text fallbacks
```
