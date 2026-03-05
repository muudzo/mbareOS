# MBARE OS — Supply Chain Operating System for Zimbabwe's Informal Sector
# Full System Architecture & Build Plan
# Post-RBZ Consultation | B2B Informal Trade | Founder: ex-Flink Netherlands

---

## EXECUTIVE CONTEXT

Mbare OS is NOT a consumer delivery app.
It is a B2B Supply Chain OS for informal retailers (tuckshops, spaza shops, market traders).

The $3B Problem:
  - 200,000+ informal traders in Zimbabwe operate cash-only, invisible to banks
  - Traders must close shops, pay transport, and travel to wholesalers
  - Delivery gaps: Delta/National Foods trucks cannot fit into congested market alleys
  - No purchase history = no credit = no insurance = no growth capital
  - RBZ cannot see or regulate the informal economy without data

Mbare OS Solution:
  - Aggregate orders via WhatsApp/USSD (meet traders where they are)
  - Deliver via micro-hub + Ngoro (pushcart) last-mile model
  - Generate alternative credit data from every transaction
  - Unlock embedded insurance + inventory financing from that data

---

## THE THREE-LAYER BUSINESS MODEL

```
LAYER 1: DIGITAL AGGREGATOR (The Interface)
─────────────────────────────────────────────
  Trader orders "Mixed Basket" via WhatsApp or USSD
  (Cooking oil + Airtime + Beverages in one order)
  Every order builds Alternative Data Profile

LAYER 2: LOGISTICS ENGINE (The "Flink" Model)
─────────────────────────────────────────────
  3-Ton Truck: Wholesaler → Micro-Hub (market edge)
  Ngoro (Pushcart): Micro-Hub → Trader doorstep
  (Gets into alleys where Delta trucks cannot)

LAYER 3: FINTECH MOAT (The Profit Engine)
─────────────────────────────────────────────
  Embedded Fire Insurance (free stock coverage for active traders)
  Inventory Financing (lend inventory using aggregated float/savings)
  RegTech Dashboard (sell data visibility to RBZ Sandbox)
```

---

## THE THREE SIDES (System Actors)

```
┌──────────────────────────────────────────────────────────────────────┐
│                           MBARE OS PLATFORM                          │
├──────────────────┬─────────────────────┬─────────────────────────────┤
│  TRADER SIDE     │   DELIVERY SIDE     │  WORKFORCE MANAGEMENT       │
│  (Client)        │   (Drivers)         │  (Operations + RegTech)     │
├──────────────────┼─────────────────────┼─────────────────────────────┤
│ WhatsApp bot     │ Tier 1: Truck Driver│ Hub Operations Dashboard    │
│ USSD (*xxx#)     │  - Bulk run from    │ Ngoro Fleet Management      │
│ SMS ordering     │    wholesaler to    │ Shift Scheduling            │
│ Web portal       │    micro-hub        │ Inventory Control           │
│                  │                     │ Analytics & Reporting       │
│ Trader profile   │ Tier 2: Ngoro       │ RBZ RegTech Dashboard       │
│ Order history    │ (Pushcart Operator) │ Credit Scoring Engine       │
│ Credit score     │  - Hub to trader    │ Insurance Management        │
│ Insurance status │    doorstep         │ Float Pool Management       │
│ Balance/float    │  - Into congested   │ Supplier Relationships      │
│ Repayment status │    market alleys    │ Financial Reconciliation    │
└──────────────────┴─────────────────────┴─────────────────────────────┘
```

---

## SYSTEM ARCHITECTURE

```
                    ┌──────────────────────────────────┐
                    │         CHANNEL LAYER            │
                    │                                  │
         ┌──────────┤  WhatsApp  USSD   SMS   Web     ├──────────┐
         │          └──────────┬───────────────────────┘          │
         │                     │                                   │
         │          ┌──────────▼───────────────────────┐          │
         │          │         API GATEWAY               │          │
         │          │     (Kong / Nginx + Rate Limit)   │          │
         │          └──┬──────┬──────┬──────┬──────┬───┘          │
         │             │      │      │      │      │               │
    ┌────▼────┐ ┌──────▼─┐ ┌──▼───┐ ┌▼──────┐ ┌───▼────┐ ┌──────▼──┐
    │ Order   │ │ Trader │ │Logis-│ │Invent-│ │Payment │ │Analytics│
    │ Service │ │ Service│ │tics  │ │ory Svc│ │Service │ │ Service │
    └────┬────┘ └──────┬─┘ └──┬───┘ └┬──────┘ └───┬────┘ └──────┬──┘
         │             │      │       │             │             │
         └─────────────┴──────┴───────┴─────────────┴─────────────┘
                                      │
              ┌───────────────────────▼──────────────────────┐
              │              DATA LAYER                       │
              │  PostgreSQL (core) | Redis (cache + sessions) │
              │  TimescaleDB (location + telemetry)           │
              └───────────────────────────────────────────────┘

              ┌───────────────────────────────────────────────┐
              │           REAL-TIME LAYER                     │
              │  Socket.io (delivery tracking, hub dashboards)│
              └───────────────────────────────────────────────┘

              ┌───────────────────────────────────────────────┐
              │         EXTERNAL INTEGRATIONS                 │
              │  EcoCash | Paynow | Africa's Talking (USSD+SMS│
              │  WhatsApp Business API | Google Maps / OSM    │
              │  Insurance Partner API | Supplier EDI/API     │
              └───────────────────────────────────────────────┘
```

---

## MICROSERVICES BREAKDOWN

### 1. trader-service
- Trader registration (phone + business name + market zone)
- KYC lite (ID number, market stall photo)
- Trader profile with purchase history
- Alternative credit score calculation (purchase frequency, volume, repayment)
- Wallet balance, float management
- Loyalty tier (Bronze → Silver → Gold → Platinum)

### 2. order-service
- Mixed basket composition
- Order lifecycle: DRAFT → CONFIRMED → PICKING → IN_TRANSIT → DELIVERED
- USSD session state machine (per MSISDN in Redis)
- WhatsApp conversational flow handler
- Recurring orders (weekly basket templates)
- Order splitting (what comes from which supplier via which hub)
- Bulk order aggregation per micro-hub (combine 20 traders' cooking oil into one truck run)

### 3. logistics-service
- Tier 1 (Truck runs): Wholesaler pickup → Micro-hub dropoff
  - Route planning for 3-ton truck across multiple pickups
  - Load manifest (what goes on this truck)
  - Delivery confirmation at hub
- Tier 2 (Ngoro runs): Micro-hub → Trader doorstep
  - Ngoro assignment (which pushcart operator handles which cluster)
  - Micro-route optimization within market zone
  - Proof of delivery (photo + trader PIN confirmation)
- ETA calculations per delivery tier
- Real-time driver/ngoro tracking (low-frequency GPS to save data)

### 4. hub-service
- Micro-hub configuration (location, capacity, coverage zones)
- Receiving stock from truck runs
- Picking lists for ngoro operators
- Inventory per hub (what's in stock right now)
- Hub manager assignment and access

### 5. inventory-service
- Product catalog (SKUs from Delta, National Foods, local suppliers)
- Supplier price sheets and MOQs (minimum order quantities)
- Demand forecasting per zone (based on historical orders)
- Reorder alerts
- Batch management (track goods by delivery batch for insurance purposes)
- Wastage + damage tracking

### 6. payment-service
- EcoCash merchant push (trader approves on their phone)
- Cash on delivery (truck driver collects, reconciles at hub)
- Credit orders (inventory financing — pay in 7/14 days)
- Float/savings account management
- Supplier payment disbursements
- Ngoro operator payout (per delivery)
- Truck driver payout

### 7. fintech-service
- **Credit Engine**: Calculate credit limit based on order history
  - Score = (purchase_frequency × avg_order_value × repayment_rate × tenure)
  - Starts at $0, grows with every on-time repayment
- **Insurance Engine**: Embedded fire insurance
  - Coverage = min(stock_value_at_last_order, policy_limit)
  - Active if trader placed order within last 30 days
  - Claims: trader reports fire → hub manager verifies → partner insurer approves
- **Float Pool**: Aggregate trader savings, use as lending capital
  - Traders deposit cash to earn 2-3% monthly (beats "pillow")
  - Pool funds inventory financing

### 8. notification-service
- SMS (Africa's Talking / BulkSMS Zimbabwe)
  - Order confirmation, delivery ETA, payment receipt
- WhatsApp (Twilio / 360dialog)
  - Conversational order flow, support
- USSD callbacks (session management)
- Push notifications (for web dashboard users: hub managers, ops team)
- No app push required — traders use USSD/WhatsApp

### 9. regtech-service (RBZ Dashboard)
- Aggregate anonymized economic activity data
- Total GMV by zone, by product category
- Trader count, active vs inactive
- Average basket size trends
- Credit disbursement + repayment rates
- Export data feeds in RBZ-required formats
- API endpoint for Central Bank read access (authenticated, rate-limited)

### 10. workforce-service
- Hub manager shift scheduling
- Ngoro operator shift management
- Truck driver scheduling (route days)
- Attendance + check-in
- Performance metrics per operator
- Payout summary for weekly/monthly payroll

### 11. analytics-service (Internal)
- Operations: orders/hr, delivery time SLA, hub throughput
- Finance: GMV, revenue, margins, credit book health
- Trader: cohort retention, LTV, churn
- Logistics: truck utilization, ngoro efficiency
- Dashboards for founders/investors

---

## TRADER ORDERING FLOWS

### WhatsApp Flow (Primary)
```
Trader: "Hi"
Bot: "Welcome to Mbare OS! What do you need today?
     1. Order goods
     2. My account
     3. Track delivery
     4. Support"

Trader: "1"
Bot: "Choose category:
     1. Cooking Oil
     2. Beverages (Mazoe, Coke)
     3. Airtime & Data
     4. Mealie Meal
     5. Mixed Basket (recommended)"

Trader: "5"
Bot: "Your last Mixed Basket was $45:
     - 4x Cooking Oil 2L ($20)
     - 2x Mazoe Orange 2L ($8)
     - 10x Airtime $2 ($20)

     Reorder same? (YES/CHANGE/NEW)"

Trader: "YES"
Bot: "Total: $45 | Credit available: $30 | Cash needed: $15
     Pay with: 1.EcoCash  2.Cash on Delivery  3.Use credit"

Trader: "1"
Bot: "Sending EcoCash request to 0771234567...
     [EcoCash push USSD sent to trader's phone]
     Approve on your phone and reply DONE"

Trader: "DONE"
Bot: "Order #MOS-0892 confirmed!
     Expected delivery: Today 2-4pm via Ngoro
     Track: *211*892#
     Save $2 next order when you refer a friend!"
```

### USSD Flow (*211#)
```
*211#
> 1. Order Goods
> 2. My Account ($balance, credit limit)
> 3. Track Order
> 4. Repay Credit
> 5. Help

(Works on any phone, zero internet, feature phone compatible)
Session state stored in Redis per MSISDN
Max 182 characters per USSD page — all screens designed within this limit
```

---

## DATABASE SCHEMA

### Core Tables (PostgreSQL)

```sql
-- Traders (the B2B customers)
traders:
  id, phone, name, business_name, market_zone_id,
  stall_number, id_number, kyc_status, credit_limit_usd,
  credit_used_usd, float_balance_usd, insurance_active,
  orders_count, total_gmv_usd, credit_score,
  created_at, last_order_at, status

-- Market Zones (Mbare Zone A/B/C, Kuwadzana, etc.)
market_zones:
  id, name, city, lat, lng, polygon_geojson,
  hub_id, delivery_fee, min_order_usd, ngoro_coverage

-- Micro Hubs
hubs:
  id, name, address, lat, lng, zone_ids[],
  manager_id, capacity_m2, status, operating_hours,
  current_stock_value_usd

-- Products / SKUs
products:
  id, name, sku, supplier_id, category,
  unit, pack_size, image_url, description,
  is_active

-- Supplier Price Sheet
supplier_prices:
  product_id, supplier_id, wholesale_price_usd,
  min_order_qty, effective_date, is_active

-- Hub Inventory
hub_inventory:
  hub_id, product_id, qty_available, qty_reserved,
  retail_price_usd, last_restocked_at, batch_id

-- Orders (aggregated at hub level after confirmation)
orders:
  id, trader_id, hub_id, status, ngoro_operator_id?,
  truck_run_id?, total_usd, delivery_fee_usd,
  payment_method, payment_status, credit_used_usd,
  created_at, confirmed_at, dispatched_at, delivered_at,
  delivery_proof_url, trader_pin_confirmed

-- Order Items
order_items:
  id, order_id, product_id, qty, unit_price_usd, subtotal_usd

-- Truck Runs (Tier 1 logistics)
truck_runs:
  id, driver_id, hub_id, supplier_ids[],
  status, manifested_value_usd, departed_at,
  arrived_at, vehicle_plate

-- Ngoro Operators
ngoro_operators:
  id, phone, name, hub_id, status,
  total_deliveries, rating, current_lat, current_lng,
  last_seen_at

-- Credit Ledger
credit_ledger:
  id, trader_id, order_id?, type(disbursement/repayment),
  amount_usd, balance_after_usd, created_at, due_date?

-- Insurance Policies (auto-generated per active trader)
insurance_policies:
  id, trader_id, coverage_usd, premium_covered_by_mbareos,
  active_from, active_until, insurer_policy_ref

-- Insurance Claims
insurance_claims:
  id, policy_id, trader_id, incident_date, incident_type,
  claimed_value_usd, approved_value_usd, status,
  hub_manager_verification, insurer_decision, paid_at

-- Float Deposits (trader savings)
float_deposits:
  id, trader_id, amount_usd, interest_rate,
  deposited_at, withdrawn_at, status

-- Ngoro Earnings
ngoro_earnings:
  id, operator_id, order_id, fee_usd, created_at, paid_out

-- Alternative Credit Data (scored weekly)
credit_scores:
  id, trader_id, score, components_json,
  calculated_at, credit_limit_recommended_usd
```

---

## ALTERNATIVE CREDIT SCORING MODEL

```
Score Components (0-100):
  A. Transaction Frequency   (25pts): orders in last 30 days
  B. Order Volume            (25pts): avg basket value trend (growing?)
  C. Repayment History       (30pts): on-time credit repayments
  D. Tenure                  (10pts): months active on platform
  E. Float Savings           (10pts): maintains savings balance

Score Bands:
  0-40:   No credit available (build history first)
  41-60:  $10-25 credit limit (1-week repayment)
  61-75:  $25-50 credit limit (2-week repayment)
  76-90:  $50-100 credit limit (2-week repayment)
  91-100: $100-200 credit limit (30-day repayment, insurance auto-upgraded)

Note: All data stays on-platform. Score explained to trader in plain language.
RBZ receives aggregate anonymized data, not individual profiles.
```

---

## NGORO (PUSHCART) DISPATCH MODEL

```
Hub receives stock from truck run
↓
System generates Picking Lists (grouped by ngoro delivery cluster)
↓
Ngoro operator scans/acknowledges their list at hub
↓
Ngoro operator takes goods into market
↓
At each trader stall:
  - Trader confirms receipt (PIN on their phone via USSD or WhatsApp reply)
  - Ngoro operator marks delivered in app
  - Cash collected (if COD) or credit marked
↓
Ngoro returns to hub, reconciles cash
↓
Ngoro earnings calculated: base per delivery + distance bonus

Cluster Logic:
  - Market divided into clusters of ~10-15 adjacent stalls
  - Each ngoro owns a cluster
  - Orders batched: if 8/15 stalls in cluster ordered today,
    one ngoro run covers all 8
  - Minimum 3 orders to activate a cluster run
    (otherwise deferred to tomorrow or aggregated with adjacent cluster)
```

---

## REGTECH DASHBOARD (RBZ Partnership)

```
What we show RBZ:
  - Total informal sector GMV (weekly, monthly, annually) by city
  - Active trader count by zone and product category
  - Top-selling product categories (food vs. airtime vs. beverages)
  - Credit book: total disbursed, total repaid, default rate
  - Trader savings (float pool) aggregate
  - Zone-level economic activity heatmap

What we DO NOT share:
  - Individual trader identities (anonymized only)
  - Individual credit scores
  - Personal financial data

Business model with RBZ:
  - Data dashboard access = regulatory goodwill + sandbox license
  - Sandbox license = ability to operate inventory financing
  - Do NOT charge RBZ for data in Phase 1 (goodwill play)
  - Phase 3+: explore formal RegTech data subscription
```

---

## TECH STACK

```
Layer                  | Technology                    | Why
-----------------------|-------------------------------|---------------------------
WhatsApp Bot           | Node.js + Twilio/360dialog    | WhatsApp Business API
USSD Engine            | Node.js + Africa's Talking    | Econet/Netone/Telecel USSD
SMS                    | Africa's Talking / BulkSMS ZW | Cheapest, local routes
Ngoro Driver App       | React Native (Expo)           | Cross-platform, one codebase
Truck Driver App       | React Native (Expo)           | Same codebase, different screens
Ops Dashboard          | Next.js 14 (App Router)       | Fast web, SSR for dashboards
RBZ Dashboard          | Next.js 14 (separate deploy)  | Isolated, auditable
API Services           | Node.js + TypeScript (Fastify)| Fast, typed, async
Database               | PostgreSQL (Supabase)         | Relational, RLS security
Cache / Sessions       | Redis (Upstash)               | USSD session state, rate limits
ORM                    | Prisma                        | Type-safe migrations
Location Telemetry     | TimescaleDB (Supabase ext)    | Time-series GPS data
File Storage           | Cloudflare R2                 | Cheap, fast, S3-compatible
Maps / Routing         | Google Maps API + OSM         | Routing for trucks, geo zones
Payments               | EcoCash API + Paynow          | Zimbabwe payment rails
Push Notifications     | Firebase FCM (ops dashboard)  | Hub managers only
Monorepo               | Turborepo + pnpm              | Shared types, one repo
CI/CD                  | GitHub Actions                | Free, reliable
Hosting                | Railway (start) → VPS later   | Cheap, managed infra
Monitoring             | Grafana + Sentry              | Errors + metrics
```

---

## DIRECTORY STRUCTURE

```
mbareOS/
├── apps/
│   ├── ngoro-app/              # React Native — Ngoro (pushcart) operator
│   ├── truck-app/              # React Native — Truck driver
│   ├── ops-dashboard/          # Next.js — Hub ops + workforce management
│   ├── rbz-dashboard/          # Next.js — RegTech data for Central Bank
│   └── landing/                # Marketing site (Next.js)
│
├── services/
│   ├── gateway/                # API Gateway (Kong config / Nginx)
│   ├── trader-service/         # Trader profiles, KYC, credit scores
│   ├── order-service/          # Order lifecycle, basket management
│   ├── logistics-service/      # Truck runs + Ngoro dispatch
│   ├── hub-service/            # Micro-hub management
│   ├── inventory-service/      # Product catalog, stock levels
│   ├── payment-service/        # EcoCash, cash, credit payments
│   ├── fintech-service/        # Credit engine, insurance, float pool
│   ├── notification-service/   # SMS, WhatsApp, USSD
│   ├── regtech-service/        # RBZ data aggregation + API
│   ├── workforce-service/      # Shift scheduling, ngoro/driver mgmt
│   └── analytics-service/      # Internal dashboards, reporting
│
├── bots/
│   ├── whatsapp-bot/           # WhatsApp ordering bot (Node.js)
│   └── ussd-bot/               # USSD state machine (Node.js)
│
├── packages/
│   ├── database/               # Prisma schema + all migrations
│   ├── types/                  # Shared TypeScript types
│   ├── ui/                     # Shared UI components (dashboard)
│   ├── utils/                  # Shared utilities
│   └── config/                 # ESLint, TSConfig, shared env
│
├── infra/
│   ├── docker/                 # Dockerfiles per service
│   ├── nginx/                  # Reverse proxy config
│   └── scripts/                # DB seed, deploy, migration scripts
│
├── docs/
│   ├── api/                    # OpenAPI specs per service
│   ├── business/               # Business model docs
│   └── runbook/                # Operations playbooks
│
├── turbo.json
├── package.json                # Root workspace
└── docker-compose.yml          # Local dev environment
```

---

## BUILD PHASES (Aligned to 6-Month Roadmap)

### PHASE 0: Foundation (Weeks 1-2)
```
Goal: Dev environment running, schema deployed, CI/CD up
[ ] Monorepo setup (Turborepo + pnpm workspaces)
[ ] PostgreSQL schema v1 (traders, orders, products, hubs)
[ ] Redis setup (USSD session management)
[ ] Docker Compose for local dev
[ ] GitHub Actions CI (lint + type-check + test)
[ ] Supabase project setup (dev + prod)
[ ] Africa's Talking sandbox account
[ ] Twilio WhatsApp sandbox account
[ ] EcoCash merchant sandbox credentials
```

### PHASE 1: Manual Pilot Tooling — Months 1-2 (Weeks 3-8)
```
Goal: Support 10-shop manual pilot in Mbare Zone C
      Validate unit economics before building automation

[ ] USSD bot v1 (order placement, order tracking, account check)
[ ] WhatsApp bot v1 (same flows as USSD, conversational UI)
[ ] Trader registration flow (phone + name + zone)
[ ] Simple order management (ops team web panel)
[ ] Hub inventory entry (manual stock management)
[ ] Cash collection reconciliation (simple ledger)
[ ] SMS confirmation on order + delivery
[ ] Ngoro delivery confirmation (WhatsApp reply "DELIVERED #orderid")
[ ] Basic reporting (daily order count, GMV, delivery success rate)

Deliverable: 10 traders ordering via WhatsApp, 2 Ngoro operators delivering,
             1 hub manager reconciling daily. All tracked in system.
```

### PHASE 2: MVP Build — Months 3-4 (Weeks 9-16)
```
Goal: Full automated MVP for 100-trader rollout

[ ] Order-service: full lifecycle automation
[ ] Ngoro app (React Native): accept orders, delivery proof, earnings
[ ] Truck driver app (React Native): manifests, hub arrival confirm
[ ] Ops dashboard v1: live order queue, ngoro map, inventory
[ ] EcoCash live integration (payment + confirmation webhook)
[ ] Credit engine v1 (calculate score, extend credit limit)
[ ] Embedded insurance logic (coverage based on last order value)
[ ] Trader account page (via WhatsApp: balance, credit, insurance status)
[ ] Float deposit flow (trader deposits cash, earns interest)
[ ] Insurance partner onboarding (identify ZB Insurance / Old Mutual ZW)
```

### PHASE 3: RBZ Sandbox Application — Months 5-6 (Weeks 17-24)
```
Goal: RBZ Sandbox submission, 100+ active traders, fintech products live

[ ] RBZ dashboard (anonymized GMV, credit, zones)
[ ] Credit disbursement + repayment flows (full lifecycle)
[ ] Insurance claims flow (report → verify → approve → pay)
[ ] Workforce management (shift scheduling for Ngoros + hub managers)
[ ] Analytics dashboard v1 (founder + investor view)
[ ] Multi-hub support (Zone A, B, C as separate hubs)
[ ] Referral program (trader refers trader, both get discount)
[ ] RBZ Sandbox application package
[ ] Load testing (simulate 500 simultaneous USSD sessions)
[ ] Security audit (payment flows, credit data)
[ ] Operations runbook v1
[ ] Monitoring + alerting (Grafana + Sentry)
```

### PHASE 4: Scale (Post-Sandbox Approval)
```
[ ] Expansion to Chitungwiza, Glen Norah, Budiriro
[ ] Supplier integrations (Delta EDI, National Foods API)
[ ] Demand forecasting (ML model for weekly restock)
[ ] Automated credit limit adjustments (weekly score recalculation)
[ ] Insurance product formalization (signed insurer partnership)
[ ] Investor dashboard + data room access
[ ] Bulawayo pilot
```

---

## UNIT ECONOMICS (Pilot Assumptions)

```
Per Delivery:
  Average basket value:          $45
  Mbare OS margin (12%):         $5.40
  Ngoro delivery fee (paid by OS): $1.50
  Net margin per delivery:       $3.90

Per Trader Per Month (10 orders):
  GMV:                           $450
  Revenue to Mbare OS:           $54
  Ngoro cost:                    $15
  Gross profit per trader:       $39

Credit Revenue:
  15% monthly fee on credit used
  Avg credit per trader: $30
  Monthly credit revenue per trader: $4.50

Insurance:
  Year 1: Insurer pays premium (goodwill partnership)
  Year 2+: Mbare OS takes underwriting fee from insurer

10 Traders (pilot):
  Monthly GMV:              $4,500
  Monthly Revenue:          $540
  Monthly Gross Profit:     ~$390

100 Traders (Month 6 target):
  Monthly GMV:              $45,000
  Monthly Revenue:          $5,400 + credit income
  Monthly Gross Profit:     ~$3,900+
```

---

## KEY RISKS & MITIGATIONS

```
Risk                         | Mitigation
-----------------------------|------------------------------------------
EcoCash API unreliable       | Cash on delivery always available
Traders distrust technology  | WhatsApp (familiar) + USSD (zero data)
Ngoro operators unreliable   | Rating system, cash float controls
Credit defaults              | Conservative scoring, small limits first
Fire insurance claim fraud   | Hub manager must verify on-site
Regulatory uncertainty       | RBZ sandbox engagement, transparent data
Load shedding at hubs        | UPS for router + ordering system, USSD needs
                             | no hub power (telco-side)
Currency/USD price changes   | Daily price sheet updates, transparent pricing
Competitor (Delta direct)    | We carry ALL brands, they only carry their own
```

---

## PILOT SUCCESS METRICS (Month 2 Review)

```
Trader Adoption:    10 traders onboarded, 8+ placing ≥2 orders/week
Delivery Success:   ≥90% of orders delivered same day
Cash Reconciliation: Ngoro cash matches system records ≥95%
Credit:             First 3 traders extended credit, 0 defaults
Repeat Order Rate:  ≥70% of traders reorder within 7 days
Unit Economics:     Gross margin ≥8% per basket
NPS equivalent:     Traders actively referring neighbors (organic)
```

---

## FIRST 30 DAYS ACTION PLAN

```
Week 1:
  [ ] Register company (Private Limited Company, Zimbabwe)
  [ ] Open business bank account
  [ ] Supabase + GitHub + Railway accounts setup
  [ ] Domain + WhatsApp Business number registered
  [ ] Africa's Talking USSD code applied for

Week 2:
  [ ] Recruit 2 Ngoro operators (market contacts)
  [ ] Identify micro-hub location (edge of Mbare Zone C)
  [ ] Approach 10 tuckshop traders — explain model, get phone numbers
  [ ] Sign first supplier (local wholesaler or Kefalos)
  [ ] Basic WhatsApp bot live (manual webhook, test with 3 traders)

Week 3-4:
  [ ] USSD code live (Africa's Talking sandbox → production)
  [ ] First real order placed via WhatsApp, delivered by Ngoro
  [ ] Cash reconciliation spreadsheet running in parallel with system
  [ ] 10 traders onboarded, ordering weekly
  [ ] Daily ops review: what broke, what traders complained about
```
