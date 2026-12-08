# TripSplit

**Plan the route. Split the bill. Settle in the fewest payments.**

[![Live app](https://img.shields.io/badge/live%20app-tripsplit--pi--six.vercel.app-0f766e)](https://tripsplit-pi-six.vercel.app)
[![SvelteKit 2](https://img.shields.io/badge/SvelteKit-2-FF3E00?logo=svelte&logoColor=white)](https://svelte.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-d9a441)](LICENSE)

TripSplit is a collaborative group-trip planner built for the messy reality of travelling with friends: people join late, leave early, pay for things in different currencies of generosity, and nobody wants to be the unpaid accountant.

**Live app:** [tripsplit-pi-six.vercel.app](https://tripsplit-pi-six.vercel.app) · **Source:** [github.com/Alankrit404/tripsplit](https://github.com/Alankrit404/tripsplit)

> Create an account with a display name, a unique username and a password. No email is needed.

---

## Try the live demo

A pre-filled trip is waiting for evaluators — no setup needed.

| | |
| --- | --- |
| **App** | https://tripsplit-pi-six.vercel.app |
| **Sign in** | `aman.sharma` / `sample1234` |
| **Trip** | Rajasthan Roadtrip |
| **Join code** | `RAJ7X2` (guest join at `/join`) |

All five demo travellers use the password `sample1234`. Sign in as
`karan.singh` to see the debtor's **Pay via UPI** link, `neha.kapoor` to see the
late joiner's shares, or `ishaan.rao` to see the early leaver's.

The demo mirrors the brief's sample scenario: Delhi → Jaipur → **Ajmer** →
Pushkar → Udaipur, four travel modes, a prepaid hotel, a late joiner (Neha,
Day 4), an early leaver (Ishaan, Day 3), 12 expenses totalling **₹37,350** and
a four-transfer settlement.

- **2-minute judge walkthrough:** [docs/DEMO.md](docs/DEMO.md) — what to click
  and which edge case each screen proves.
- **Requirement-by-requirement evidence:** [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

> Sign in as `aman.sharma` to see admin tools. If you close the trip to view the
> final report, reopen it from Settings so the next evaluator sees the full app.

---

## 60-second tour

1. **Create an account.** Pick a display name, a unique username and a password. You sign in with your username; there is no email step.
2. **Plan a trip.** Add the route, dates and as many stops as you need, with a travel mode for every leg.
3. **Invite the group.** Share the join code or link. Friends can join as guests with just a name, or sign in to their own account.
4. **Add expenses as they happen.** Eligible members are pre-checked from their join date; late joiners are never charged for days before they arrived.
5. **Open Balances.** See who paid, who consumed and the smallest set of transfers that clears every debt. Pay a trip mate in one tap with UPI, then record the payment.
6. **Open Report** for category and day charts, paid-vs-consumed, CSV and print/PDF. **Finalise** closes the trip and makes it read-only until reopened.
7. **Ask the Plan tab.** Get a day-by-day itinerary grounded in your real route, dates and budget, and add any suggestion to the route with one tap.

---

## Why it is different

Most expense splitters assume everyone was on the trip from day one. TripSplit treats **time** as a first-class part of the ledger:

- **Late joiners are never charged for before they joined.** Neha joins on Day 4, so the Day 1–3 expenses simply do not include her.
- **People who leave early stop being charged.** Ishaan leaves on Day 3; his share of the Udaipur hotel is zero.
- **Admins can override one expense** when the group agrees to treat someone differently, without corrupting the date rules.
- **Every rupee is accounted for.** Money is stored as integer paise; equal splits use largest-remainder rounding so shares always sum to the expense total.
- **Settlement is provably minimal** for groups up to 12 people (zero-sum subset DP), with a greedy fallback above that.

---

## Problem statement alignment

| What the brief asks for | How TripSplit delivers it |
| --- | --- |
| Plan a multi-stop group trip | Unlimited stops, per-leg travel modes, dates/times, notes, Leaflet map and server-side geocoding |
| Split shared expenses fairly | Equal or exact splits in integer paise, paid-by tracking, categories, notes, edit/delete with an audit trail |
| Handle friends joining late or leaving early | Per-member join/leave windows, date-aware eligibility, admin overrides for individual expenses |
| Settle the group with minimal friction | Live balances, minimum-transaction settlement, payment ledger and UPI one-tap handoff |
| Keep everyone accountable | Roles, activity feed, immutable history for leavers, close/finalise with reopen |
| Low-friction onboarding | Display name + username + password (no email), or guest join with a 6-character code |
| Go beyond the basics | Gemini trip planner, four Material 3 themes, dark mode, responsive mobile layout, CSV/PDF reports |

A requirement-by-requirement map with file paths, tests and demo evidence is in
[docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

---

## Features

### Route planning
- Any number of stops, one-tap reordering guarded by a trip version check.
- Per-leg travel mode: car, bus, train, flight, bike, walk; distance and notes.
- Geocoding via OpenStreetMap Nominatim (proxied server-side, no API key).
- Leaflet route map with numbered stops, automatically fitted bounds.
- Dates, arrival/departure times, computed duration of stay and free-text notes per stop.

### AI trip assistant
- A **Plan** tab that reads the live trip — route, dates, traveller counts, stop notes and spend — before it answers.
- Ask for things to see, places to eat, nearby gems, or a day-by-day plan.
- Powered by **Google Gemini** (`gemini-3.5-flash-lite` by default, configurable with `GEMINI_MODEL`); the API key stays server-side.
- Suggestions arrive as cards with **Add stop**; nothing is written to the trip until a member confirms.
- Grounded with free data: Wikivoyage city guides, Wikipedia geosearch for nearby landmarks, and Photon for coordinates.
- Per-stop **Ask AI** button on the route jumps straight into a focused question.
- Chat threads survive tab switches for the session; a failed or expired thread starts fresh automatically.
- Without `GEMINI_API_KEY`, the Plan tab explains that the assistant is not configured and the rest of the app works normally.

### Themes and appearance
- Four **Material 3** colour schemes: Atlas Teal, Cobalt Transit, Terracotta Horizon, and Pine & Moss.
- Light and dark mode for every scheme, switchable from the account menu on any screen.
- A dedicated theme switcher on the dashboard, plus one-tap dark-mode toggles.
- Choices are saved per device in `localStorage` and applied before first paint, so there is no theme flash.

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

### UPI payments
- Add a UPI ID once from **Your profile**; it is visible only to signed-in members of your trips.
- People who owe you get a **Pay via UPI** button that opens any UPI app with the payee, amount and a trip note prefilled.
- Copy a UPI ID in one tap when a payment link is not practical.
- TripSplit never handles or holds money — it only builds a standard `upi://pay` intent.
- If you leave the app to pay, the transfer is remembered for 24 hours and the Balances tab asks whether it went through when you return.
- Recording the resulting payment still goes through the normal ledger, so balances stay auditable.

### Report
- Category donut and day-wise spend chart (hand-rolled SVG, no chart library).
- Paid vs consumed table, biggest expense, highest day/category.
- **CSV export** and **print / PDF** layout.
- Finalise by closing the trip.

### Collaboration
- Shareable join link and 6-character join code.
- Real-time-ish sync: the open trip polls every 4.5 seconds and refreshes when the tab regains focus.
- Activity feed (who added what, who joined/left, payments).
- Admin tools: edit trip, close/reopen, promote/demote, mark members left/active.
- Members can leave and rejoin with the trip code; history stays in the ledger and future expenses exclude them while they are away.

---

## Extra features beyond the brief

- **Username + password accounts** — display names can repeat, sign-in is case-insensitive, and no email address is collected or required.
- **Four Material 3 themes and light/dark mode**, saved per device.
- **UPI handoff** — one-tap `upi://pay` links with the payee, amount and trip note prefilled; TripSplit never touches the money.
- **Profile settings** for display name and UPI ID, reachable from the account menu.
- **Live route map** with numbered stops and a dashed route line, plus server-side geocoding through OpenStreetMap.
- **Payment ledger** — record real transfers and see them applied to balances, with payment history.
- **Minimum-transaction settlement plan**, copyable to the group chat.
- **Activity feed** — every add, edit, delete, join, leave and payment is attributed.
- **CSV export and a print/PDF report layout.**
- **Search, category and member filters** on expenses.
- **Background polling** every 4.5 seconds plus refresh-on-focus, with a visible sync indicator.
- A friendly error boundary and a branded 404 page.
- **Admin overrides** per share, recorded on the split row.
- **Computed stop duration**, leg distance/time/cost and daily spend totals.
- **Gemini-powered AI trip planner** that suggests real places and hands them to the route as one-tap cards.

---


## Screenshots

| Landing / sign-up | Trip overview |
| --- | --- |
| ![Landing page with the sign-up panel open](docs/screenshots/landing.png) | ![Trip overview with route map, spend and settlement](docs/screenshots/overview.png) |

| AI trip planner | Route builder |
| --- | --- |
| ![Plan tab powered by Gemini](docs/screenshots/plan.png) | ![Route builder with map, stops and leg modes](docs/screenshots/route.png) |

| Expenses | Settlement |
| --- | --- |
| ![Expenses grouped by day with filters](docs/screenshots/expenses.png) | ![Balances with the UPI payment link for the payer](docs/screenshots/balances.png) |

| Report | Themes |
| --- | --- |
| ![Trip report with category and day charts](docs/screenshots/report.png) | ![Four Material 3 themes and light/dark mode](docs/screenshots/themes.png) |

| Mobile |
| --- |
| ![Mobile trip overview at 390 px](docs/screenshots/mobile.png) |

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

The sample trip (5 people, 12 expenses, ₹37,350) settles in **4 transfers**:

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
- The expense form warns when a date falls outside the trip dates and asks for confirmation.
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

- **SvelteKit 2** with **Svelte 5** runes, Vite 7 and TypeScript
- **Tailwind CSS 4** with a Material 3 token system, four colour themes and light/dark modes
- **PostgreSQL on Neon** + **Drizzle ORM** (`postgres.js`, pooled endpoint, `prepare: false`)
- **JWT cookie auth** with `jose`, passwords hashed with `bcryptjs`; accounts are display name + unique username + password, with no email required
- Server-rendered pages with a small JSON API, client polling for live state
- **Leaflet** + OpenStreetMap tiles, `@lucide/svelte` icons, `svelte-sonner` toasts
- **Google Gemini** (`@google/genai`) for the server-side trip planner, grounded with Wikivoyage, Wikipedia and Photon
- **Vitest** for money, split, settlement, username and UPI tests
- Hand-rolled SVG charts; no paid APIs and no chart library

---

## Local development

### 1. Requirements

- Node.js 20+ (Vercel runs the app on Node.js 22)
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
GEMINI_API_KEY="your-ai-studio-key"
```

`DATABASE_URL` should be the pooled Neon endpoint; `DATABASE_URL_UNPOOLED` is used for schema pushes. On local networks whose system resolver refuses `*.neon.tech`, the database client automatically resolves Neon hosts through public DNS.

`GEMINI_API_KEY` comes from [Google AI Studio](https://aistudio.google.com/apikey) and works on the free tier; billing is not required. The key is only read server-side. `GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`. Without a key, the rest of the app works and the Plan tab explains that the assistant is not configured.

### 4. Schema and optional sample data

```bash
npm run db:push
```

To load a sample Rajasthan trip with five people, twelve expenses and a four-transfer settlement:

```bash
npm run db:seed
```

The seed is idempotent for its own sample rows: it deletes and recreates that trip, its members, stops, expenses and payments. It prints the sample password, usernames and join code, and the sample accounts can sign in with their usernames (for example `aman.sharma`).

### 5. Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and create an account with just a name and password.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (Vercel adapter) |
| `npm run preview` | Serve the production build locally |
| `npm run check` / `npm run typecheck` | Svelte + TypeScript diagnostics |
| `npm test` | Vitest unit suites |
| `npm run db:push` | Push the Drizzle schema |
| `npm run db:seed` | Seed optional sample data |

---

## Tests

```bash
npm test
```

**101 tests pass** across nine suites with **97.5% line coverage** of the
domain core, covering:

- username normalization and case/whitespace-insensitive matching,
- rupee ⇄ paise conversion, formatting and input parsing,
- equal split largest-remainder rounding (including 3-way and 7-way cases),
- exact split validation, including missing, extra and zero shares,
- eligibility windows for late joiners and early leavers,
- admin overrides and rejection of non-admin overrides,
- net balance calculation with payments,
- settlement minimality, zero-sum partitioning and the greedy fallback,
- rejection when balances do not sum to zero,
- IST date keys, multi-day ranges and `datetime-local` round-trips,
- API error mapping (`ApiError`, `ZodError`, `MoneyError`, unexpected),
- UPI intent building, amount formatting and VPA validation.

```bash
npm test               # unit tests
npm run test:coverage  # V8 coverage for the domain core
npm run verify         # type-check + tests + production build
```

The same commands are the full pre-deploy gate. The module map, authorisation
matrix and money invariants live in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

The money logic is pure TypeScript and never calls an LLM.

### Verification snapshot

| Gate | Result |
| --- | --- |
| `npm run check` | 0 errors, 0 warnings |
| `npm test` | 101 tests across 9 suites |
| `npm run test:coverage` | 97.55% lines, 96.28% statements |
| Lighthouse on `/` | Performance 100 desktop / 99 mobile, Accessibility 100, Best Practices 100, SEO 100 |
| Lighthouse on `/signup`, `/join` | Accessibility 100, Best Practices 100, SEO 100 |

---

## Security

- Passwords are hashed with **bcrypt**; sessions are signed JWTs in `HttpOnly`, `SameSite=Lax` cookies that are `Secure` in production.
- Every write route re-checks the session, trip membership, role and trip status on the server. Client-side checks are UX only.
- All request bodies pass through **Zod** schemas; database access is parameterised through Drizzle.
- Baseline headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS) and a small per-IP rate limiter protect auth and AI endpoints.
- Login answers are constant-shape and compare a dummy hash for unknown usernames, reducing timing-based account enumeration.
- `GEMINI_API_KEY`, `AUTH_SECRET` and database URLs live only in Vercel environment variables; `.env*` is gitignored and only `.env.example` is committed.
- UPI support builds a standard `upi://pay` intent only — TripSplit never receives, holds or moves money.

---

## Accessibility

- Every page has exactly one `<main>` landmark, and "Skip to content" is the first focusable element.
- A single visible `:focus-visible` ring covers links, buttons, inputs, tabs and dialogs.
- Motion respects `prefers-reduced-motion`; layout is responsive from small phones up.
- Trip tabs expose `aria-current`; icon-only controls carry labels and password visibility buttons announce their state.
- Forms use native labels, `autocomplete`, `required`/`minlength` and helper text, so password managers and screen readers work without custom widgets.
- The marketing surface uses a contrast-safe accent, and Lighthouse accessibility is verified at 100 on the public pages.

---

## Project layout

```
src/
  routes/
    api/                 auth, profile, trips, stops, legs, expenses, payments, assistant, geocode
    trips/[id]/          server load + the live trip shell
    trips/new/           create a trip
    dashboard/           trip list, create and join
    signup/, join/       account creation and guest join (sign-in lives on /)
  lib/
    components/          Svelte UI primitives, auth, theme and profile components
    components/trip/     overview, route, plan, expenses, balances, report, dialogs
    server/              auth, access control, state builder, DB, activity, AI assistant
    upi.ts               UPI intent builder and pending-payment memory
    theme.svelte.ts      theme catalogue and persistence
    money.ts             paise conversion, formatting, split maths
    settlement.ts        minimum-transaction engine
    ledger.ts            eligibility and balance derivation
    types.ts             shared state and domain types
scripts/seed.ts          optional sample data
tests/                   Vitest suites
docs/ARCHITECTURE.md     layers, authorisation matrix, money invariants, trade-offs
docs/DEMO.md             judge credentials and a 2-minute walkthrough
docs/REQUIREMENTS.md     requirement-by-requirement evidence map
```

---

## Deployment

The app is deployed on Vercel with a Neon Postgres database. The GitHub repository is connected to the Vercel project: pushes to `main` deploy to production, and pull requests get preview deployments.

1. Import the repository into Vercel.
2. Set `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `AUTH_SECRET` for Production and Preview.
3. Optionally set `GEMINI_API_KEY` (and `GEMINI_MODEL`) to enable the Plan tab's AI assistant. Everything else works without it.
4. Deploy. The build command is `npm run build`.
5. Run `npm run db:push` and `npm run db:seed` once against the production database.

No secrets are committed. `.env.local` is gitignored; `.env.example` documents the required variables.

The Vercel adapter in `svelte.config.js` pins functions to `sin1` (Singapore) and Node.js 22 so they run next to the Neon database (`ap-southeast-1`). API round trips stay at a few hundred milliseconds instead of crossing to the default US region.

---

## API surface

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create an account with name, username + password |
| `POST` | `/api/auth/login` | Sign in with username + password |
| `POST` | `/api/auth/logout` | Clear the session |
| `GET/PATCH` | `/api/profile` | Read profile / save a UPI ID |
| `GET/POST` | `/api/trips` | List / create trips |
| `GET/PATCH` | `/api/trips/[id]` | Full state / edit trip |
| `POST` | `/api/trips/join` | Join by code |
| `POST` | `/api/trips/[id]/close` | Close or reopen |
| `POST` | `/api/trips/[id]/stops` | Add a stop |
| `PATCH/DELETE` | `/api/trips/[id]/stops/[stopId]` | Edit / remove |
| `POST` | `/api/trips/[id]/stops/reorder` | Reorder all stops |
| `POST` | `/api/trips/[id]/assistant` | Ask the AI trip assistant |
| `PATCH` | `/api/trips/[id]/legs/[legId]` | Change leg mode/details |
| `POST` | `/api/trips/[id]/expenses` | Add an expense |
| `PUT/DELETE` | `/api/trips/[id]/expenses/[expenseId]` | Edit / delete |
| `POST` | `/api/trips/[id]/payments` | Record a settlement payment |
| `PATCH` | `/api/trips/[id]/members/[memberId]` | Leave, remove, promote, mark active |
| `GET` | `/api/geocode?q=` | Search places |

Every write route validates the session, membership, role and trip status server-side. Client checks are only for UX.

---

## License

MIT — built for the GDG IIT Patna PromptWars hackathon.
