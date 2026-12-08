# Judge demo guide

Everything below runs on the live deployment — no setup, no local install.

| | |
| --- | --- |
| **App** | https://tripsplit-pi-six.vercel.app |
| **Sign in** | `aman.sharma` / `sample1234` |
| **Trip** | **Rajasthan Roadtrip** |
| **Join code** | `RAJ7X2` (guest join at `/join`) |

All five demo travellers use the password `sample1234`:

| Login | What it shows |
| --- | --- |
| `aman.sharma` | Admin and creditor view; close/reopen the trip |
| `karan.singh` | Debtor view with the **Pay via UPI** link to Aman |
| `neha.kapoor` | Late joiner: no shares before Day 4 |
| `ishaan.rao` | Early leaver: no shares after Day 3, 18:00 |
| `riya.mehta` | Regular member view |

## Why this trip

The demo is pre-filled to mirror the brief's sample scenario (Section 9):

- **Route:** Delhi → Jaipur → **Ajmer** → Pushkar → Udaipur, with Ajmer inserted
  between two existing stops after the trip started.
- **Modes:** train, car, bike and bus on the four legs.
- **Travellers:** Aman (admin), Riya, Karan, **Ishaan** (left on Day 3) and
  **Neha** (joined on Day 4).
- **Spend:** 12 expenses totalling **₹37,350**, including a prepaid Jaipur
  haveli stay, train tickets, cabs, scooter rentals, meals and activities.
- **Settlement:** four transfers, all shown on the Balances tab.

## Two-minute walkthrough

1. **Overview** — total spent, per-person position, next stop and the activity
   feed. Everything is live data from Postgres.
2. **Route** — the Leaflet map, five ordered stops and a travel mode on every
   leg. Open a journey to change its mode; reorder with the arrows.
3. **Plan** — ask the Gemini assistant something like
   *"Plan a relaxed Day 2 in Jaipur around the food we already booked."*
   It answers from the real route, dates, members and spend, and returns place
   cards with an **Add stop** button. The model never writes to the database.
4. **Expenses** — filter by category or person. Open **Dinner at Chokhi Dhani**
   (₹2,400, Day 2) to see the equal split among the three people who were there.
   Neha is absent from every Day 1–3 expense; Ishaan is absent from every
   expense after he left on Day 3 at 18:00.
5. **Balances** — paid vs consumed for each member and the minimal settlement:
   Karan → Aman ₹4,112.50, Ishaan → Aman ₹3,512.50, Neha → Aman ₹650,
   Riya → Aman ₹362.50. Sign in as `karan.singh` and open Balances to see the
   **Pay via UPI** link next to the ₹4,112.50 transfer; it builds a standard
   `upi://pay` intent for Aman's demo VPA (`aman.sharma@okhdfcbank`) with
   `am=4112.50&cu=INR`. UPI is intentionally visible only to the person paying.
6. **Report** — category donut, day-by-day bars, paid-vs-consumed table, CSV
   export and print/PDF.
7. **Close the trip** — Settings → **Close trip**. New expenses are blocked and
   the report becomes the final statement. Reopen it afterwards from the same
   dialog so the next evaluator sees the full interactive app.

## Guest join

Sign out, open `/join`, enter code `RAJ7X2` and any name. The guest is added at
the current time, so they are not charged for earlier expenses. This is the
fastest way to prove the join-time rule without creating an account.

## Edge cases to spot-check

| Scenario | Where to see it |
| --- | --- |
| Person joins mid-trip | Neha (joined Day 4) has no shares in Day 1–3 expenses |
| Person leaves early | Ishaan (left Day 3, 18:00) has no shares after that |
| Split among only some people | Open any expense; participants are listed per expense |
| Payer is also a participant | Aman pays the train tickets and also carries his own share |
| Uneven amounts | Every expense's shares sum exactly to its total |
| Circular debts | Balances → settlement clears all four nets in four transfers |
| Two people edit at once | Route reorder takes a row lock and checks the trip version; a stale edit gets a 409 |
| Stop inserted mid-route | Ajmer sits between Jaipur and Pushkar |
| Travel mode changed | Route → open a leg and change its mode |

## If you only have 60 seconds

Sign in → open **Rajasthan Roadtrip** → **Balances** (settlement + UPI) →
**Report** (charts) → **Plan** (AI assistant). That covers the four core
requirements and three extra features.
