# TripSplit

**Plan the route. Split the bill. Settle in the fewest payments.**

[![Live demo](https://img.shields.io/badge/live%20demo-tripsplit--pi--six.vercel.app-0f766e)](https://tripsplit-pi-six.vercel.app)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-d9a441)](LICENSE)

TripSplit is a collaborative group-trip planner built for the messy reality of travelling with friends: people join late, leave early, pay for things in different currencies of generosity, and nobody wants to be the unpaid accountant.

**Live demo:** [tripsplit-pi-six.vercel.app](https://tripsplit-pi-six.vercel.app) · **Source:** [github.com/Alankrit404/tripsplit](https://github.com/Alankrit404/tripsplit) · **Demo trip:** Rajasthan Roadtrip · **Join code:** `RAJ7X2` · **Demo password:** `demo1234`

> The demo is fully seeded and needs no account. Click **Open the live demo** on the landing page, or open the trip and use the sparkle button in the header to switch between the five demo personas (Aman, Riya, Karan, Ishaan, Neha).

---

## 60-second demo tour

1. **Open the demo** from the landing page. You land as Aman, the trip admin, on the seeded Rajasthan trip.
2. **Compare perspectives** with the sparkle button. Neha joined on Day 4, so the Delhi and Jaipur days are not in her share. Ishaan left on Day 3, so Udaipur is not in his.
3. **Add an expense.** Eligible members are pre-checked from the date; a date before Neha joined shows her as outside the window, with an admin-only override.
4. **Open Balances.** Four transfers clear the whole ledger — Karan, Ishaan, Neha and Riya all pay Aman.
5. **Record a payment** or copy the settlement plan into the group chat.
6. **Open Report** for category and day charts, paid-vs-consumed, CSV and print/PDF. **Finalise** closes the trip and makes it read-only until reopened.

---

## Why it is different

Most expense splitters assume everyone was on the trip from day one. TripSplit treats **time** as a first-class part of the ledger:

- **Late joiners are never charged for before they joined.** Neha joins on Day 4, so the Day 1–3 expenses simply do not include her.
- **People who leave early stop being charged.** Ishaan leaves on Day 3; his share of the Udaipur hotel is zero.
- **Admins can override one expense** when the group agrees to treat someone differently, without corrupting the date rules.
- **Every rupee is accounted for.** Money is stored as integer paise; equal splits use largest-remainder rounding so shares always sum to the expense total.
- **Settlement is provably minimal** for groups up to 12 people (zero-sum subset DP), with a greedy fallback above that.

---

## Features

### Route planning
- Any number of stops, one-tap reordering with optimistic updates.
- Per-leg travel mode: car, bus, train, flight, bike, walk; distance and notes.
- Geocoding via OpenStreetMap Nominatim (proxied server-side, no API key).
- Leaflet route map with numbered stops, automatically fitted bounds.
- Dates, arrival/departure times, computed duration of stay and free-text notes per stop.

### Expenses
- Equal or exact splits, entered in rupees and stored in paise.
- Paid-by member selector, category, date/time, notes.
- Eligible participants are pre-selected from their join/leave window; ineligible people are visibly disabled.
- Admin override for a specific share, recorded as `isOverride` on the split row.
- Edit and delete with activity-log entries.
- Fixed/prepaid costs (hotel, cab, tickets) can be logged up front with a future date and an exact list of payers.
- Search, category filter, member filter and day grouping.

### Balances and settlement
- Live `paid − consumed + payments` per member.
- Minimum-transaction settlement plan with "who pays whom" rows.
- Record real payments between members; they adjust balances without changing the trip total.
- Closed trips are read-only until reopened.

### Report
- Category donut and day-wise spend chart (hand-rolled SVG, no chart library).
- Paid vs consumed table, biggest expense, highest day/category.
- **CSV export** and **print / PDF** layout.
- Finalise by closing the trip.

### Collaboration
- Shareable join link and 6-character join code.
- Real-time-ish sync: SWR polling every few seconds plus optimistic updates for the actor.
- Activity feed (who added what, who joined/left, payments).
- Admin tools: edit trip, close/reopen, promote/demote, mark members left/active.
- Demo persona switcher on the seeded trip.

---

## Extra features beyond the brief

- **Demo persona switcher** — try the trip as any member, including the late joiner and the person who left.
- **Live route map** with numbered stops and a dashed route line, plus server-side geocoding through OpenStreetMap.
- **Payment ledger** — record real transfers and see them applied to balances, with payment history.
- **Minimum-transaction settlement plan**, copyable to the group chat.
- **Activity feed** — every add, edit, delete, join, leave and payment is attributed.
- **CSV export and a print/PDF report layout.**
- **Search, category and member filters** on expenses.
- **Optimistic updates** for the actor and background polling for everyone else, with a visible sync indicator.
- **Route-level loading skeletons**, a friendly error boundary and a branded 404 page.
- **Admin overrides** per share, recorded on the split row.
- **Computed stop duration**, leg distance/time/cost and daily spend totals.
- **Reseedable demo data** with a one-click demo session.

---


## Screenshots

| Landing | Trip overview |
| --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![Trip overview](docs/screenshots/overview.png) |

| Expenses | Settlement |
| --- | --- |
| ![Expenses](docs/screenshots/expenses.png) | ![Balances](docs/screenshots/balances.png) |

| Report | Mobile |
| --- | --- |
| ![Report](docs/screenshots/report.png) | ![Mobile](docs/screenshots/mobile.png) |

| Route builder |
| --- |
| ![Route builder](docs/screenshots/route.png) |

---

## How the money works

### Integer paise, always

Every amount enters the system as rupees and is converted once to integer paise. There is no floating-point arithmetic in balances or settlement.

### Equal splits

`floor(total / n)` for everyone, then the remainder is distributed one paisa at a time using **largest remainder** ordering (stable by member order). The sum of shares is guaranteed to equal the total.

```
₹100 / 3  →  33.34, 33.33, 33.33
```

### Exact splits

Every share is entered explicitly and the API rejects the expense unless the shares sum exactly to the total.

### Eligibility windows

A member is included in an expense when:

```
spentAt >= joinedAt && (leftAt is null || spentAt <= leftAt)
```

Ineligible members are excluded by default and cannot be added by a normal member. Only an admin can override an individual share, and the override is stored on the split row.

### Balances

```
net = paid − consumed + paymentsSent − paymentsReceived
```

The sum of all nets is always zero; the settlement engine throws if it is not.

### Minimum settlement

For up to 12 non-zero balances the engine partitions people into the maximum number of zero-sum groups with a bitmask DP, then settles each group. A group of `k` people with no proper zero-sum subset takes exactly `k − 1` transfers, so the result is minimal. Larger groups fall back to the classic largest-debtor/largest-creditor greedy matching.

The demo trip (5 people, 12 expenses, ₹37,350) settles in **4 transfers**:

| From | To | Amount |
| --- | --- | --- |
| Karan | Aman | ₹4,112.50 |
| Ishaan | Aman | ₹3,512.50 |
| Neha | Aman | ₹650.00 |
| Riya | Aman | ₹362.50 |

---

## Edge cases handled

- Zero-amount and negative-amount expenses are rejected.
- Exact shares that do not sum to the total are rejected.
- An expense date outside the trip range is rejected.
- A member cannot be added outside their join/leave window without an admin override.
- Payments to yourself are rejected; both parties must be trip members.
- A member who left cannot add expenses or payments.
- A closed trip rejects all writes until reopened.
- The last admin cannot demote themselves or leave without another admin.
- Settlement ignores zero balances and never emits self-transfers.
- Deleting a stop recomputes leg positions and removes orphaned legs.
- Reordering validates the full stop set and bumps the trip version.
- Reorders are serialised with a row lock and a version check; a simultaneous edit gets a 409 and a refresh prompt instead of overwriting the route.
- Expense create, edit and delete run in database transactions, so concurrent adds cannot corrupt shares or totals.
- Duplicate join attempts are idempotent; joining a trip you are already in returns the existing membership.
- Session cookies are HttpOnly, SameSite=Lax, signed JWTs; all write routes re-check membership and role.

---

## Stack

- **Next.js 15** App Router, React 19, TypeScript
- **Tailwind CSS 4** with a custom teal/coral design system
- **PostgreSQL on Neon** + **Drizzle ORM** (`postgres.js`, pooled endpoint, `prepare: false`)
- **JWT cookie auth** with `jose`, passwords hashed with `bcryptjs`
- **SWR** polling for live state, optimistic UI for writes
- **Leaflet** + OpenStreetMap tiles, `lucide-react` icons, `sonner` toasts
- **Vitest** for money, split and settlement tests
- Hand-rolled SVG charts; no paid APIs and no chart library

---

## Local development

### 1. Requirements

- Node.js 20+
- A Postgres database (Neon free tier works)

### 2. Install

```bash
git clone https://github.com/Alankrit404/tripsplit.git
cd tripsplit
npm install
```

### 3. Environment

```bash
cp .env.example .env.local
```

Fill in:

```env
DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://.../neondb?sslmode=require"
AUTH_SECRET="$(openssl rand -hex 32)"
```

`DATABASE_URL` should be the pooled Neon endpoint; `DATABASE_URL_UNPOOLED` is used for schema pushes. On some Linux setups where the system resolver refuses `*.neon.tech`, set `LOCAL_DNS_FIX=1` (the app then resolves through a public DNS server for database connections only).

### 4. Schema and demo data

```bash
npm run db:push
npm run db:seed
```

The seed is idempotent for its own demo rows: it deletes and recreates the demo trip, users, stops, expenses and payments. It prints the join code and demo password.

### 5. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Open the live demo**, or sign in as `aman@demo.tripsplit.app` / `demo1234`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit suites |
| `npm run db:push` | Push the Drizzle schema |
| `npm run db:seed` | Seed the Rajasthan demo |

---

## Tests

```bash
npm test
```

**23 tests pass**, covering:

- rupee ⇄ paise conversion and formatting,
- equal split largest-remainder rounding (including 3-way and 7-way cases),
- exact split validation,
- eligibility windows for late joiners and early leavers,
- admin overrides,
- net balance calculation with payments,
- settlement minimality, zero-sum partitioning and the greedy fallback,
- rejection when balances do not sum to zero.

The money logic is pure TypeScript and never calls an LLM.

---

## Project layout

```
src/
  app/
    api/                 auth, trips, stops, legs, expenses, payments, geocode
    trips/[id]/          the live trip shell (server entry + client tabs)
    dashboard/           trip list, create and join
    login/, signup/, join/
  components/
    trip/                overview, route, expenses, balances, report, dialogs
    ui.tsx               button, input, modal, badge, avatar
  lib/
    money.ts             paise conversion, formatting, split maths
    settlement.ts        minimum-transaction engine
    ledger.ts            eligibility and balance derivation
    state.ts             builds the full TripState payload
    db/schema.ts         Drizzle tables and enums
scripts/seed.ts          demo data
tests/                   Vitest suites
```

---

## Deployment

The app is deployed on Vercel with a Neon Postgres database. The GitHub repository is connected to the Vercel project: pushes to `main` deploy to production, and pull requests get preview deployments.

1. Import the repository into Vercel.
2. Set `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `AUTH_SECRET` for Production and Preview.
3. Deploy. The build command is `npm run build`.
4. Run `npm run db:push` and `npm run db:seed` once against the production database.

No secrets are committed. `.env.local` is gitignored; `.env.example` documents the required variables.

`vercel.json` pins functions to `sin1` (Singapore) so they run next to the Neon database (`ap-southeast-1`). API round trips stay at a few hundred milliseconds instead of crossing to the default US region.

---

## API surface

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Clear the session |
| `POST` | `/api/auth/demo` | Switch demo persona |
| `POST` | `/api/demo/start` | Create/reset the seeded demo session |
| `GET/POST` | `/api/trips` | List / create trips |
| `GET/PATCH` | `/api/trips/[id]` | Full state / edit trip |
| `POST` | `/api/trips/join` | Join by code |
| `POST` | `/api/trips/[id]/close` | Close or reopen |
| `POST` | `/api/trips/[id]/stops` | Add a stop |
| `PATCH/DELETE` | `/api/trips/[id]/stops/[stopId]` | Edit / remove |
| `POST` | `/api/trips/[id]/stops/reorder` | Reorder all stops |
| `PATCH` | `/api/trips/[id]/legs/[legId]` | Change leg mode/details |
| `POST` | `/api/trips/[id]/expenses` | Add an expense |
| `PATCH/DELETE` | `/api/trips/[id]/expenses/[expenseId]` | Edit / delete |
| `POST` | `/api/trips/[id]/payments` | Record a settlement payment |
| `PATCH` | `/api/trips/[id]/members/[memberId]` | Leave, promote, mark left/active |
| `GET` | `/api/geocode?q=` | Search places |

Every write route validates the session, membership, role and trip status server-side. Client checks are only for UX.

---

## License

MIT — built for the GDG IIT Patna PromptWars hackathon.
