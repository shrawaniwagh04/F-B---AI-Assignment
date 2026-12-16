# MOD-03 SUB — Discovery & Subscription: Build Plan

| Field | Value |
|---|---|
| Module | MOD-03 · Code `SUB` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Search cooks within a radius, show a cook's menu, price and rating, record dietary needs and addresses, and sell a calendar-month lunch subscription for one person or a group. Buying holds capacity on every working day, then hands off to FIN for payment; the gateway's confirmation activates it, failure or timeout releases the hold.

Follows v0.3: per-meal price × working days (D-08), 10% on top (D-09), price frozen until next month (D-12), Mon–Fri (D-16), lunch only (D-07). `PAUSED` is not a subscription status (pause is per meal, MOD-05).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-01 IAM, MOD-02 COOK | Accounts, guards, `cook.service` (price, cut-off, diet match, active cooks) |
| **ORD-T-01 to ORD-T-06** (pulled forward) | `meal` table, `transition`, `tryAssign`, `holdMeal`, `confirmHeld`, `releaseHeld`, `spare`, diet snapshots |
| **FIN-T-01 to FIN-T-04** (pulled forward) | Ledger core, mock gateway, `fin.createPayment`, signed webhook, `fin.creditBalance` |
| CORE-T-09, CORE-T-10 | Working days, haversine |
| Stubs | `ord.rankScore` returns 0 until ORD-T-12; rating summary returns "New" until RAT-T-03 |

## 3. Build Order

1. Schema → 2. Addresses and diet → 3. Search and quote → 4. Subscribe with hold → 5. Activation, failure, expiry → 6. Groups → 7. Month end, renew, ops end → 8. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| SUB-T-01 | Migration `003_sub.sql`: `saved_address`, `dietary_need`, `dietary_note`, `subscription`, `subscription_member`, `subscription_purchase`, `group_invite` | `server/migrations/003_sub.sql` | design 4 | COOK-T-01 |
| SUB-T-02 | Settings `sub.searchRadiusKm = 5`, `sub.paymentHoldMinutes = 15`, `sub.renewOfferFromDay = 25` | `server/seed/settings.js` | Q-01, Q-40 defaults | CORE-T-04 |
| SUB-T-03 | Saved addresses CRUD with map pin, drop note, `reception_only`; delete refused while used by an active subscription | `modules/sub/routes.js`, `service.js`, `repo.js` | FR-42 (drop note), design 6 | SUB-T-01 |
| SUB-T-04 | `GET/PUT /me/diet`: fixed codes + note (max 200), `JAIN` implies `VEG`; publish `diet.changed` so ORD refreshes `HELD`/`SCHEDULED` snapshots | `service.js` | SUB-WF-03, SUB-RL-04, FR-05 | ORD-T-06 |
| SUB-T-05 | `GET /cooks/search?addressId=` or `lat,lng`: active cooks within radius; `distanceKm`, `mealPricePaise`, rating or "New", `spareNext5`, `dietMatch`, `menuPublished`; order by `ord.rankScore`, full cooks last | `service.js` | SUB-WF-01, FR-01, SUB-SEC-03 | COOK-T-04, ORD-T-05 |
| SUB-T-06 | `quote(cookId, members, startDate)` and `GET /subscriptions/quote`: first open day, calendar month end, working days, gross, credit used, due; 422 `NOT_WORKING_DAY` when 0 days | `modules/sub/quote.js` | SUB-WF-04 step 2, D-08, Q-41 | FIN-T-02 |
| SUB-T-07 | `POST /subscriptions`: validate members, radius, diet ack (422 `DIET_MISMATCH`), overlap (409 `DUPLICATE`); one `BEGIN IMMEDIATE` inserts subscription, members, purchase, and `ord.holdMeal` per member × day; any refusal rolls back → 409 `CAPACITY_FULL` with dates; amount always from the server | `service.js` | SUB-WF-04, SUB-RL-02, -03, SUB-EC-01, -02, SUB-SEC-04 | SUB-T-06, ORD-T-04 |
| SUB-T-08 | Payment hand-off: `due = 0` → activate at once; else `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` and return checkout data | `service.js` | SUB-WF-04 step 4 | FIN-T-04 |
| SUB-T-09 | `onPurchasePaid(purchaseId)`: one transaction → purchase `PAID`, subscription and members `ACTIVE`, `ord.confirmHeld`; publish `subscription.activated` | `service.js` | SUB-WF-04 step 5, SUB-AC-04, SUB-EC-04 | SUB-T-07 |
| SUB-T-10 | `onPurchaseFailed(purchaseId)` and job `expireHolds` (every tick): purchase `FAILED`/`EXPIRED`, `ord.releaseHeld`, initial subscription `CANCELLED` with reason | `service.js`, `jobs.js` | SUB-WF-04 step 6 | SUB-T-07, CORE-T-07 |
| SUB-T-11 | Group invites: `POST /groups/invites { phone }` (random 32-byte token, hashed, 72 h, single use) and `POST /groups/invites/:token/accept` | `modules/sub/groups.js` | SUB-WF-05, SUB-SEC-05, Q-04 default | SUB-T-01 |
| SUB-T-12 | `POST /subscriptions/:id/members`: `ADD_MEMBER` purchase for that member's remaining working days at the frozen price, same hold-then-pay flow | `groups.js` | SUB-WF-05 step 2, SUB-AC-07 | SUB-T-07, SUB-T-11 |
| SUB-T-13 | `GET /subscriptions` (owner or member) and `GET /subscriptions/:id` (meals from ORD, money from FIN); ownership checks | `routes.js` | SUB-WF-06, SUB-SEC-01 | SUB-T-09 |
| SUB-T-14 | Job `endSubscriptions` (00:10): past `end_date` → `ENDED`. `POST /subscriptions/:id/renew` from day 25: same cook, members, address at the **current** price via SUB-T-07 | `jobs.js`, `service.js` | SUB-WF-07, D-12, Q-40 default | SUB-T-07 |
| SUB-T-15 | Ops: `GET /ops/subscriptions` (OPS, FINANCE) and `POST /ops/subscriptions/:id/end` → future meals before cut-off `CANCELLED_BY_OPS`, status `ENDED`, `OPS_ENDED` | `routes.js` | Q-03 default | ORD-T-02 |
| SUB-T-16 | Seed: addresses and diet for 10 subscribers; 6 active subscriptions (one group of 3) for this month | `server/seed/sub.js` | — | COOK-T-14 |
| SUB-T-17 | Customer screens SUB-S01 to SUB-S08 (find cooks, cook page incl. COOK-S06, subscribe with quote and diet tick, payment wait screen polling status, my subscription, diet, addresses, group) | `web/src/customer/` | design 8, SUB-AC-08 ("Lunch" only) | CORE-T-14 |
| SUB-T-18 | Ops screen SUB-S09 subscriptions list with End | `web/src/ops/subscriptions/` | design 8 | SUB-T-15 |
| SUB-T-19 | Tests in `sub.test.js` (Section 5) | `modules/sub/sub.test.js` | SUB-AC-01 – 08 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| SUB-AC-01 | Cooks at 3 km and 7 km, one `INACTIVE` at 1 km → only the 3 km cook | SUB-T-05 |
| SUB-AC-02 | Cook page: menu, `mealPricePaise = 11000` for a ₹100 cook, rating | SUB-T-17, COOK-T-11 |
| SUB-AC-03 | PEANUT + JAIN → every created meal's `diet_snapshot` has both | SUB-T-04, SUB-T-07 |
| SUB-AC-04 | Subscribe → `PENDING_PAYMENT`, meals `HELD`; signed callback → `ACTIVE`, meals `SCHEDULED` | SUB-T-09 |
| SUB-AC-05 | Capacity 1, one day already full → 409 listing that date; no meals left behind | SUB-T-07 |
| SUB-AC-06 | 10 parallel subscribes for the last slot → exactly 1 subscription with meals | SUB-T-07 |
| SUB-AC-07 | Owner + 2 members → 3 meals per working day, all counted as committed | SUB-T-12 |
| SUB-AC-08 | No meal-type field in the API; UI shows "Lunch" only | SUB-T-17 |
| extra | Start 18 Jan 2027 → 10 working days × price | SUB-T-06 |
| extra | Hold expires → meals deleted, subscription `CANCELLED` | SUB-T-10 |
| extra | Credit covers the full amount → activated without a payment | SUB-T-08 |

## 6. Settings and Seed

| Key | Default |
|---|---|
| `sub.searchRadiusKm` | 5 |
| `sub.paymentHoldMinutes` | 15 |
| `sub.renewOfferFromDay` | 25 |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-01 | 5 km straight line |
| Q-03 | No subscriber cancel or switch; ops can end |
| Q-04 | One payer, one address, own diet per member |
| Q-05 | Warning in search; "I understand" tick to subscribe |
| Q-39 | Refuse when full on any day; no waitlist |
| Q-40, Q-41 | No auto-renew; calendar month, mid-month start pays the days left |
| Q-52 | Consent for dietary data not designed (needs legal input) |

## 8. Done When

- All SUB-AC tests pass, including the 10-way race.
- Activation only ever comes from FIN's verified callback, never from the app.
- The `ord.rankScore` and rating stubs are replaced once ORD-T-12 and RAT-T-03 are done.
