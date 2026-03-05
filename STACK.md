# MBARE OS — Optimized Tech Stack
# Designed for Zimbabwe: Low Data, Load Shedding, Feature Phones, Cost

---

## THE CORE PRINCIPLE: DO MORE WITH LESS

Zimbabwe constraints:
  - Mobile data: ~$0.10-0.20/MB (data is expensive)
  - Connectivity: 2G/3G common outside CBD, frequent dropouts
  - Devices: Low-end Android ($30-80 phones), 1-2GB RAM
  - Power: Load shedding 8-18hrs/day in some areas
  - Budget: No VC money yet — zero-waste infra spend

Solution: Collapse as many services as possible into Supabase.
          Every separate service = more cost, more failure points.

---

## ARCHITECTURE: MONOLITH-FIRST

```
Instead of:
  10 microservices × hosting × networking × maintenance
  = expensive, complex, hard to debug in the field

We build:
  1 Modular API (Fastify) — all business logic in one process
  1 Supabase project — replaces 5+ separate services
  Cloudflare Workers — for latency-critical USSD only
  2 React Native apps — Ngoro + Truck driver
  1 Next.js dashboard — Ops + workforce
```

### What Supabase Replaces (Single $25/mo service)
```
Without Supabase:          With Supabase:
  PostgreSQL hosting    ─┐
  Redis (sessions)       │
  S3/R2 (file storage)   ├── All replaced by one Supabase project
  Auth service           │
  Realtime/WebSockets   ─┘
```

---

## FULL STACK BREAKDOWN

### 1. TRADER CHANNELS (Zero/Low Data)

| Channel | Technology | Why |
|---------|-----------|-----|
| USSD (`*211#`) | Africa's Talking USSD API | Zero data, works on any phone, Econet/Netone/Telecel |
| WhatsApp Bot | 360dialog + Node.js webhook | WhatsApp pre-installed, uses ~1KB/message |
| SMS | Africa's Talking SMS | Fallback, works with no data at all |
| Web | Next.js PWA (server-rendered) | For traders with data — tiny JS bundle |

**Why 360dialog over Twilio for WhatsApp:**
- 3x cheaper per message for Africa
- Direct WhatsApp Business API partner
- No per-message USD pricing spikes

**USSD Design Rules (Zimbabwe compliance):**
- Every screen ≤182 characters (MTN/Econet limit)
- Session timeout: 2 minutes (telco-enforced)
- State stored in Redis (Upstash free tier)
- Response time: <800ms (telco drops at 3s) → deploy on Cloudflare Workers

---

### 2. BACKEND API

**Technology: Single Fastify + TypeScript monolith**

```
Why Fastify (not Express, not NestJS):
  - 2-3x faster than Express (lower CPU = cheaper server)
  - Built-in schema validation (reduces bugs)
  - Lower memory usage (important on small VMs)
  - TypeScript-native

Why monolith (not microservices):
  - You have 1-3 engineers, not 30
  - No network overhead between services
  - One deploy, one log stream, one process to debug
  - Split to services only when ONE module causes scale problems

Structure: Domain modules inside one process
  src/
    modules/
      trader/       # trader profiles, KYC, credit
      order/        # order lifecycle, basket
      logistics/    # truck runs, ngoro dispatch
      inventory/    # products, stock, hubs
      payment/      # EcoCash, cash, credit
      fintech/      # scoring, insurance, float
      workforce/    # shifts, scheduling
      regtech/      # RBZ data aggregation
    bots/
      ussd/         # USSD state machine
      whatsapp/     # WhatsApp conversation engine
```

**Hosting: Railway**
- $5-20/month
- Auto-deploy from GitHub
- Zero devops overhead
- Scales vertically when needed

---

### 3. DATABASE LAYER

**Technology: Supabase (PostgreSQL 15 + everything)**

```
What you get for $25/month:
  PostgreSQL 15          — relational DB with full SQL
  Supabase Realtime      — live order updates for ops dashboard
  Supabase Storage       — delivery proof photos, trader KYC docs
  Supabase Auth          — phone OTP auth (if needed)
  PostGIS extension      — geospatial queries (zones, radius)
  pg_cron extension      — scheduled jobs (credit scoring, reports)
  Row Level Security     — fine-grained data access control
  Supabase Edge Functions— lightweight serverless if needed

Why not self-hosted PostgreSQL:
  - Managed backups, point-in-time recovery
  - No DBA needed
  - Free realtime subscription broadcasts
  - Built-in CDN for storage assets
```

**Redis: Upstash (serverless Redis)**
```
Use for:
  - USSD session state (per MSISDN, TTL=3min)
  - Rate limiting (prevent USSD/WhatsApp abuse)
  - Short-lived caches (product catalog, 5min TTL)

Cost: Free tier = 10,000 commands/day (more than enough for pilot)
Why Upstash not self-hosted: Serverless, no idle cost
```

---

### 4. MOBILE APPS (Ngoro + Truck Driver)

**Technology: React Native (Expo) — one codebase, two apps**

```
Low-data optimizations:
  - Images: served at 200px thumbnails until tapped
  - API calls: only fetch what's on screen, cache aggressively
  - GPS: report location every 30s (not 5s) — saves data + battery
  - Offline mode: WatermelonDB for local SQLite storage
    → Queue delivery confirmations offline
    → Sync when signal returns
  - Assets: bundled locally (no CDN requests for icons/UI)

Low-end phone optimizations:
  - Hermes JS engine (Expo default) — 40% less RAM
  - No heavy animations (FlatList, not ScrollView for lists)
  - Image caching with expo-image
  - Background tasks limited (save battery)

Minimum phone spec target:
  - Android 8.0+, 1GB RAM, 4G/3G/2G data
  - App bundle size target: <20MB
```

**Two apps from one codebase:**
```
mbareOS/apps/driver-app/
  /src/screens/ngoro/    — ngoro-specific screens
  /src/screens/truck/    — truck driver-specific screens
  app.config.js          — switch via EXPO_PUBLIC_DRIVER_TYPE env var
```

---

### 5. OPS & WORKFORCE DASHBOARD

**Technology: Next.js 14 (App Router) + Tailwind CSS**

```
Low-data optimizations:
  - Server-side rendering (SSR): HTML sent from server, not built in browser
  - No heavy charting libs: custom SVG charts or lightweight alternatives
  - Supabase Realtime for live updates (WebSocket, but only on ops screens)
  - Table virtualization (only render visible rows)
  - Progressive enhancement (works without JS for read-only views)

Hosting: Vercel (free tier for single project)
  - CDN-delivered globally, fast even from Zimbabwe servers
  - Auto-deploy from GitHub

Authentication: Supabase Auth
  - Hub managers: email + OTP
  - Ops admin: email + password + 2FA
  - RBZ dashboard: separate isolated Vercel deploy
```

---

### 6. DATA EFFICIENCY RULES (All Services)

```
API responses:
  - Always gzip compressed (Fastify plugin: fastify-compress)
  - Return only requested fields (never SELECT *)
  - Cursor-based pagination (never offset — degrades at scale)
  - HTTP/2 (built into Railway + Vercel)
  - Cache-Control headers on all GET endpoints

Images:
  - Upload: resize to max 1200px before storage (sharp in upload handler)
  - Serve: Supabase Storage transformations (auto-resize per device)
  - Format: WebP (50% smaller than JPEG)
  - Delivery proof photos: max 400KB per photo

WhatsApp messages:
  - No images in order confirmations (text only saves data)
  - Compact message format (avoid padding/whitespace)
  - Quick reply buttons (trader taps, doesn't type)

USSD:
  - Pre-computed responses where possible (cached in Redis)
  - No on-demand DB queries in USSD hot path
    → Product catalog cached in Redis, refreshed every 10min
```

---

### 7. PAYMENT RAILS

| Method | Provider | Integration |
|--------|---------|-------------|
| EcoCash | EcoCash Merchant API (direct) | Webhook confirms payment |
| OneMoney | Netone API | Same push USSD pattern |
| Card / ZimSwitch | Paynow Zimbabwe | Aggregator, handles cards |
| Cash on Delivery | Internal ledger | Ngoro collects, reconciles at hub |
| Credit (inventory finance) | Internal | Platform-managed, repay via EcoCash |

**EcoCash flow (zero friction for trader):**
```
1. Trader places order (WhatsApp/USSD)
2. System sends EcoCash PUSH to trader's phone
3. Trader approves on their OWN phone (no app, no card, no PIN shared)
4. EcoCash webhook fires → order confirmed
5. Trader gets SMS receipt

Total data used by trader: 0KB (EcoCash runs on USSD, not internet)
```

---

### 8. OFFLINE & LOAD-SHEDDING RESILIENCE

```
Ngoro App:
  - WatermelonDB (SQLite): stores today's delivery list locally
  - No internet needed once list is downloaded at start of shift
  - Delivery confirmations queued locally, sync on reconnect
  - Works fully offline for 4-hour delivery session

Ops Dashboard:
  - Supabase Realtime auto-reconnects on network restore
  - Last known state shown during disconnect (no blank screen)
  - Hub manager can view + update orders in offline mode via cached data

USSD Bot:
  - Lives on Africa's Talking infra (telco-side, always up)
  - Does NOT require hub to have internet — works if only mobile network up
  - Traders can track orders via USSD even during hub power outage

SMS fallback:
  - Every critical event triggers an SMS (order confirmed, delivery ETA, delivery done)
  - Cost: ~$0.01/SMS — worth every cent for reliability
```

---

### 9. HOSTING COST SUMMARY (Pilot Phase)

```
Service                  | Provider      | Monthly Cost
-------------------------|---------------|---------------
API (Fastify monolith)   | Railway       | $5-10
Database + storage       | Supabase      | $25
Redis (USSD sessions)    | Upstash       | $0 (free tier)
Ops Dashboard hosting    | Vercel        | $0 (free tier)
USSD + SMS               | Africa's Talk | ~$10 (usage-based)
WhatsApp messages        | 360dialog     | ~$5-15 (usage)
Domain                   | Cloudflare    | $12/year
CI/CD                    | GitHub Actions| $0 (free)
Error tracking           | Sentry        | $0 (free tier)
                         |               |
TOTAL PILOT              |               | ~$55-70/month
```

---

### 10. STACK ANTI-PATTERNS (What We Avoid)

```
AVOID                        | REASON
-----------------------------|------------------------------------------
Kubernetes / Docker Swarm    | Over-engineering for <1000 orders/day
GraphQL                      | Adds complexity, REST is fine + faster to build
10 separate microservices    | Too complex for 1-3 person team
MongoDB                      | Relational data (orders, credit) needs SQL
Electron desktop app         | Ops team uses web browser on laptop
Native Swift/Kotlin apps     | React Native = one codebase, faster iteration
Stripe/PayPal                | No support for EcoCash, don't use
AWS full stack                | $$$, over-engineered, Railway is fine
React Query + Apollo + Redux | USSD/WhatsApp bots don't need frontend state
Heavy WebSocket everywhere   | Only ops dashboard needs realtime
```

---

## SUMMARY: WHAT WE BUILD WITH

```
Channel Layer:   Africa's Talking (USSD + SMS) + 360dialog (WhatsApp)
API Backend:     Fastify monolith on Railway
Database:        Supabase (PostgreSQL + Realtime + Storage + Auth)
Sessions/Cache:  Upstash Redis
Mobile Apps:     React Native (Expo) — offline-first
Web Dashboard:   Next.js on Vercel — SSR
Payments:        EcoCash Merchant API + Paynow
Monitoring:      Sentry (free) + Railway built-in metrics
CI/CD:           GitHub Actions
Total/month:     ~$55-70 (scales with usage, not flat cost)
```

This stack handles 10 traders (pilot) to 1,000 traders without changing infrastructure.
At 10,000 traders, you scale Railway vertically and upgrade Supabase — still cheaper than
building microservices from day one.
