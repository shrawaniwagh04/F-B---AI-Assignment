# MOD-03 SUB — Discovery & Subscription: Task List

| Field | Value |
|---|---|
| Module | MOD-03 · Code `SUB` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 3 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 19 build tasks · 11 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Addresses and diet → 3. Search and quote → 4. Subscribe with hold → 5. Activation, failure, expiry → 6. Groups → 7. Month end, renew, ops end → 8. Screens.

## 2. Tasks

- [x] **SUB-T-01** Migration `003_sub.sql`: `saved_address`, `dietary_need`, `dietary_note`, `subscription`, `subscription_member`, `subscription_purchase`, `group_invite` — needs COOK-T-01
- [x] **SUB-T-02** Settings `sub.searchRadiusKm = 5`, `sub.paymentHoldMinutes = 15`, `sub.renewOfferFromDay = 25` — needs CORE-T-04
- [x] **SUB-T-03** Saved addresses CRUD with map pin, drop note, `reception_only`; delete refused while used by an active subscription — needs SUB-T-01
- [x] **SUB-T-04** `GET/PUT /me/diet`: fixed codes + note (max 200), `JAIN` implies `VEG`; publish `diet.changed` so ORD refreshes `HELD`/`SCHEDULED` snapshots — needs ORD-T-06
- [x] **SUB-T-05** `GET /cooks/search?addressId=` or `lat,lng`: active cooks within radius; `distanceKm`, `mealPricePaise`, rating or "New", `spareNext5`, `dietMatch`, `menuPublished`; order by `ord.rankScore`, full cooks last — needs COOK-T-04, ORD-T-05
- [x] **SUB-T-06** `quote(cookId, members, startDate)` and `GET /subscriptions/quote`: first open day, calendar month end, working days, gross, credit used, due; 422 `NOT_WORKING_DAY` when 0 days — needs FIN-T-02
- [x] **SUB-T-07** `POST /subscriptions`: validate members, radius, diet ack (422 `DIET_MISMATCH`), overlap (409 `DUPLICATE`); one `BEGIN IMMEDIATE` inserts subscription, members, purchase, and `ord.holdMeal` per member × day; any refusal rolls back → 409 `CAPACITY_FULL` with dates; amount always from the server — needs SUB-T-06, ORD-T-04
- [x] **SUB-T-08** Payment hand-off: `due = 0` → activate at once; else `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` and return checkout data — needs FIN-T-04
- [x] **SUB-T-09** `onPurchasePaid(purchaseId)`: one transaction → purchase `PAID`, subscription and members `ACTIVE`, `ord.confirmHeld`; publish `subscription.activated` — needs SUB-T-07
- [x] **SUB-T-10** `onPurchaseFailed(purchaseId)` and job `expireHolds` (every tick): purchase `FAILED`/`EXPIRED`, `ord.releaseHeld`, initial subscription `CANCELLED` with reason — needs SUB-T-07, CORE-T-07
- [x] **SUB-T-11** Group invites: `POST /groups/invites { phone }` (random 32-byte token, hashed, 72 h, single use) and `POST /groups/invites/:token/accept` — needs SUB-T-01
- [x] **SUB-T-12** `POST /subscriptions/:id/members`: `ADD_MEMBER` purchase for that member's remaining working days at the frozen price, same hold-then-pay flow — needs SUB-T-07, SUB-T-11
- [x] **SUB-T-13** `GET /subscriptions` (owner or member) and `GET /subscriptions/:id` (meals from ORD, money from FIN); ownership checks — needs SUB-T-09
- [x] **SUB-T-14** Job `endSubscriptions` (00:10): past `end_date` → `ENDED`. `POST /subscriptions/:id/renew` from day 25: same cook, members, address at the **current** price via SUB-T-07 — needs SUB-T-07
- [x] **SUB-T-15** Ops: `GET /ops/subscriptions` (OPS, FINANCE) and `POST /ops/subscriptions/:id/end` → future meals before cut-off `CANCELLED_BY_OPS`, status `ENDED`, `OPS_ENDED` — needs ORD-T-02
- [x] **SUB-T-16** Seed: addresses and diet for 10 subscribers; 6 active subscriptions (one group of 3) for this month — needs COOK-T-14
- [x] **SUB-T-17** Customer screens SUB-S01 to SUB-S08 (find cooks, cook page incl. COOK-S06, subscribe with quote and diet tick, payment wait screen polling status, my subscription, diet, addresses, group) — needs CORE-T-14
- [x] **SUB-T-18** Ops screen SUB-S09 subscriptions list with End — needs SUB-T-15
- [x] **SUB-T-19** Tests in `sub.test.js` (Section 5) — needs all above

### Pulled forward into this slot

Built now because this module calls them. They are ticked in their own module's list.

- FIN-T-01 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot)
- FIN-T-02 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Ledger core
- FIN-T-03 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): `PaymentGateway` interface (`createOrder`, `verifyWebhook`, `refund`) and `MockGateway`…
- FIN-T-04 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (amount recomputed fro…
- ORD-T-01 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Migration `005_ord.sql`
- ORD-T-02 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): `ord.transition(mealId, to, { actorId, source, note })`
- ORD-T-03 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): `tryAssign(tx, cookId, date, opts)`
- ORD-T-04 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Wrappers over `tryAssign`
- ORD-T-05 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Read helpers `committed`, `spare`, `maxCommittedFrom`
- ORD-T-06 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Meal creation details
- PRM-T-01 ([PRM tasks](../MOD-04-trial-referral/tasks.md)): Migration `004_prm.sql`

## 3. Acceptance Tests

One test per row, in `server/src/modules/sub/sub.test.js` unless the task says otherwise.

- [ ] **SUB-AC-01** Cooks at 3 km and 7 km, one `INACTIVE` at 1 km → only the 3 km cook (SUB-T-05)
- [ ] **SUB-AC-02** Cook page: menu, `mealPricePaise = 11000` for a ₹100 cook, rating (SUB-T-17, COOK-T-11)
- [ ] **SUB-AC-03** PEANUT + JAIN → every created meal's `diet_snapshot` has both (SUB-T-04, SUB-T-07)
- [ ] **SUB-AC-04** Subscribe → `PENDING_PAYMENT`, meals `HELD`; signed callback → `ACTIVE`, meals `SCHEDULED` (SUB-T-09)
- [ ] **SUB-AC-05** Capacity 1, one day already full → 409 listing that date; no meals left behind (SUB-T-07)
- [ ] **SUB-AC-06** 10 parallel subscribes for the last slot → exactly 1 subscription with meals (SUB-T-07)
- [ ] **SUB-AC-07** Owner + 2 members → 3 meals per working day, all counted as committed (SUB-T-12)
- [ ] **SUB-AC-08** No meal-type field in the API; UI shows "Lunch" only (SUB-T-17)
- [ ] **Extra** Start 18 Jan 2027 → 10 working days × price (SUB-T-06)
- [ ] **Extra** Hold expires → meals deleted, subscription `CANCELLED` (SUB-T-10)
- [ ] **Extra** Credit covers the full amount → activated without a payment (SUB-T-08)

## 4. Done When

- [ ] All SUB-AC tests pass, including the 10-way race.
- [ ] Activation only ever comes from FIN's verified callback, never from the app.
- [ ] The `ord.rankScore` and rating stubs are replaced once ORD-T-12 and RAT-T-03 are done.
