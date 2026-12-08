# Requirement coverage

Where each requirement from the TripSplit brief is implemented, and how to
verify it. File paths are relative to the repository root.

## Core requirements

### 4.1 Trip and group management

| # | Requirement | Implementation | Evidence |
| - | --- | --- | --- |
| 1 | Name, origin, destination, dates, base currency | `NewTripForm.svelte`, `tripCreateSchema` in `validation.ts` | Create a trip; `tests/validation.test.ts` |
| 2 | Invite via link or join code | `joinCode` in `db/schema.ts`, `/join`, `/api/trips/join` | Demo code `RAJ7X2` |
| 3 | Join anytime; join time recorded | `trip_members.joined_at`, guest join route | Neha in the demo |
| 4 | Mark left/inactive from a point | `PATCH /api/trips/[id]/members/[memberId]` sets `leftAt` | Ishaan in the demo; `tests/ledger.test.ts` |
| 5 | Admin and Member roles | `memberRoleEnum`, `assertAdmin` in `server/access.ts` | Admin tools in Settings |
| 6 | Shared trip data for every member | `buildTripState` in `server/state.ts`; visible-tab polling in `TripShell.svelte` | Two browsers on the same trip |

### 4.2 Route planning

| # | Requirement | Implementation | Evidence |
| - | --- | --- | --- |
| 1 | Origin, destination, any number of stops | `stops` table; Route tab | Demo has five stops |
| 2 | Add, remove, edit and reorder at any time | `/api/trips/[id]/stops`, `/stops/reorder`, `/stops/[stopId]` | Ajmer inserted mid-route |
| 3 | Six travel modes per leg | `travelModeEnum`; `legs/[legId]` PATCH | Train, car, bike, bus in the demo |
| 4 | Arrival/departure, duration, notes | `stops.arrive_at`, `depart_at`, `notes` | Stop dialog |
| 5 | Route shared with the group | Same read model and polling | Two browsers |

### 4.3 Expense tracking

| # | Requirement | Implementation | Evidence |
| - | --- | --- | --- |
| 1 | Title, amount, category, date, payer, participants | `ExpenseDialog.svelte`, `expenseSchema` | 12 demo expenses |
| 2 | Equal and exact splits | `resolveShares` in `server/expense.ts` | `tests/expense.test.ts` |
| 3 | Late-joiner/early-leaver rule + admin override | `isEligibleAt` in `ledger.ts`; override flag per share | Neha, Ishaan and `tests/expense.test.ts` |
| 4 | Fixed/prepaid costs entered up front | Any expense can carry a future or past date and explicit payer/participants | Jaipur haveli and airport pickup |
| 5 | Rounding always adds up | `splitEqual` largest-remainder in `money.ts` | `tests/money.test.ts` |

### 4.4 Live balances

| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Running net balance per person | `computeBalances` in `ledger.ts` | Balances tab; `tests/ledger.test.ts` |

### 4.5 End-of-trip analysis and settlement

| # | Requirement | Implementation | Evidence |
| - | --- | --- | --- |
| 1 | Total cost and per-person spend | `totals` in `buildTripState`, `ReportTab.svelte` | Report tab |
| 2 | Category breakdown with charts | `Donut.svelte`, `perCategory` | Report tab |
| 3 | Day-wise spending trend | `DayBars.svelte`, `perDay` | Report tab |
| 4 | Paid vs consumed per person | `HorizontalBars.svelte` | Report tab |
| 5 | Minimised settlement | `buildSettlement` in `settlement.ts` | Four transfers in the demo; `tests/settlement.test.ts` |

### 4.6 Frontend and experience

- Consistent Material 3 token system across four seed themes and light/dark
  mode (`app.css`, `theme.svelte.ts`).
- Responsive from small phones up (`docs/screenshots/mobile.png`).
- Loading, empty and error states in the trip tabs; toasts for API errors.
- Fast expense entry: one dialog, category presets, participant checkboxes and
  a running exact-share total.

### 4.7 Deployment

- Live public URL: https://tripsplit-pi-six.vercel.app
- Vercel project pinned to `sin1` and Node 22 (`svelte.config.js`).
- Database: Neon Postgres; secrets only in Vercel environment variables.
- `.env.example` documents every variable; no keys are committed.

## Edge cases from Section 5

| Scenario | Implementation |
| --- | --- |
| Person joins mid-trip | `isEligibleAt` compares `spentAt` with `joinedAt`; demo Neha |
| Person leaves early | Same check against `leftAt`; demo Ishaan |
| Split among only some people | `participantIds` is stored per expense |
| Payer included in the split | `computeBalances` nets paid minus consumed, so a payer's own share cancels |
| Amounts that do not divide evenly | Largest-remainder `splitEqual`; sum is asserted in tests |
| Circular debts | Zero-sum group partition in `buildSettlement` |
| Two people editing at once | Postgres transactions; reorder row-locks the trip and rejects a stale version with 409 |
| New stop between two stops | `POST /stops` inserts and shifts positions; demo Ajmer |
| Travel mode changed | `PATCH /legs/[legId]` persists and bumps the trip version |

## Extra features

All of these work on the deployed site and are described in the README:

- Gemini-powered Plan tab with live trip grounding, Wikipedia/Wikivoyage tools
  and one-tap stop proposals (`server/assistant.ts`).
- UPI payment intents with a 24-hour pending-payment memory (`upi.ts`).
- Four Material 3 themes, light/dark mode, no flash on first paint.
- Username-only accounts (no email) plus guest join.
- Route map with geocoding, per-leg distance/time/cost.
- Activity feed, member leave/rejoin, admin promote/demote.
- CSV export and print/PDF report.
- Security headers, per-IP rate limits and timing-safe login.
- 101 unit tests across nine suites; `npm run verify` is the full gate.

## How to run the checks

```bash
npm ci
npm run check          # svelte-check: 0 errors, 0 warnings
npm test               # 101 tests, 9 suites
npm run test:coverage  # ~97% line coverage of the domain core
npm run verify         # check + tests + production build
```

The live demo walkthrough is in [DEMO.md](DEMO.md).
