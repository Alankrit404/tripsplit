# Architecture

TripSplit is a SvelteKit app with a deliberately small, layered core. The goal
is that money rules are pure functions, HTTP handlers only orchestrate, and the
UI never computes a balance.

```
src/routes/**/+server.ts     HTTP boundary: authenticate, validate, delegate
src/lib/server/*             orchestration: access, state, expense, assistant
src/lib/{money,ledger,...}   pure domain logic — no SvelteKit, no database
src/lib/server/db/*          Drizzle schema + one pooled Postgres client
src/lib/components/**        presentation only; never computes money
```

## Request lifecycle

1. `src/hooks.server.ts` rate-limits credential and AI POSTs, then attaches
   security headers to every response.
2. A `+server.ts` handler wraps its body in `handle(...)`, which normalises
   `ApiError`, `ZodError` and `MoneyError` into `{ error }` JSON.
3. `getTripAccess(cookies, tripId)` resolves the session, the trip and the
   caller's membership row.
4. The operation asserts what it needs: `assertActiveMember`, `assertTripOpen`,
   `assertAdmin` or `assertCanEditExpense`.
5. `parseBody(request, schema)` validates the body with Zod.
6. A domain function runs (`resolveShares`, `buildSettlement`, `computeBalances`)
   — pure, deterministic, unit-tested.
7. Drizzle writes expense + shares inside one transaction and `logActivity`
   records an audit entry.
8. `buildTripState(access)` returns the complete read model for the screen.

## Authorisation matrix

| Action                        | Session | Member | Active | Trip open | Admin | Owner |
| ----------------------------- | :-----: | :----: | :----: | :-------: | :---: | :---: |
| View a trip                   |    ✓    |   ✓    |        |           |       |       |
| Add expense / stop / leg      |    ✓    |   ✓    |   ✓    |     ✓     |       |       |
| Edit or delete an expense     |    ✓    |   ✓    |   ✓    |     ✓     |   ✓   |   ✓   |
| Override someone's join dates |    ✓    |   ✓    |   ✓    |     ✓     |   ✓   |       |
| Remove a member / close trip  |    ✓    |   ✓    |   ✓    |     ✓     |   ✓   |       |
| Change own profile / UPI      |    ✓    |        |        |           |       |   ✓   |

"Owner" means the user who created that expense. The admin can edit any expense;
everyone else can only edit their own.

## Money invariants

- Every amount is an integer in minor units (paise). No floats in storage,
  arithmetic or API payloads.
- Equal splits use largest-remainder: shares sum to the total exactly.
- Exact splits are rejected unless they sum to the total exactly.
- A member is charged only for expenses dated inside their join/leave window;
  an admin override is recorded per share (`isOverride`).
- `net = paid − consumed + settlementDelta`, so recorded payments move both
  sides toward zero and the sum of all nets is always zero.
- Settlement plans are derived on read. Up to 12 people, a bitmask DP partitions
  balances into the maximum number of zero-sum groups, which yields the minimum
  number of transfers. Larger groups use the greedy fallback.
- Nothing is cached. Two clients polling concurrently converge because both
  derive from the same immutable rows.

## State flow

```
write request ──► Postgres ──► buildTripState ──► JSON ──► client
                                                     ▲
              visible-tab poll every 4.5 s ──────────┘
              (paused while document.hidden, refresh on focus)
```

Polling was chosen over websockets deliberately: it survives serverless
cold starts, needs no connection state, and is free on the Vercel/Neon tier.
The cost is bounded by pausing timers in background tabs.

## Testing strategy

| Layer            | How it is covered                                          |
| ---------------- | ---------------------------------------------------------- |
| Domain core      | Vitest unit tests (`tests/`), pure functions, no mocks      |
| HTTP helpers     | `api.test.ts` covers the error envelope and body parsing    |
| Validation       | `validation.test.ts` covers every request schema            |
| UI / integration | Production smoke tests against the deployed app             |
| Build            | `npm run verify` (type-check + tests + build)               |

```bash
npm test               # 101 unit tests, 9 suites
npm run test:coverage  # V8 coverage for the domain core
npm run verify         # check + tests + production build
```

`npm run verify` runs all three gates in one command, and it is the same
sequence to wire into any CI runner before deploying.

## Extending safely

Adding a mutation:

1. Add or extend a Zod schema in `src/lib/validation.ts`.
2. Add the route under `src/routes/api/trips/[id]/...` and start with
   `getTripAccess` + the relevant `assert*` helpers.
3. Put the rule in a pure module and unit-test it before wiring the route.
4. Write related rows in one transaction; log an activity entry.
5. Return the updated state or the created row; the client refreshes state.

## Trade-offs

- **No currency conversion.** A trip has one stored currency; converting display
  amounts on the fly would break the integer invariants and make balances
  ambiguous. Formatting is locale-aware via `Intl.NumberFormat`.
- **English-only UI.** Copy currently lives with the components it belongs to;
  dates and amounts already use `Intl`, so a locale layer can be added without
  touching the money core. A half-translated UI would be worse for users than a
  consistent one.
- **Per-instance rate limiting.** Vercel may run several instances, so the
  in-memory limiter is defence in depth, not a global quota. Vercel's own
  platform limits remain the outer bound.
- **No ORM magic.** Drizzle keeps queries explicit and parameterised, which
  makes the authorisation-sensitive reads auditable.
