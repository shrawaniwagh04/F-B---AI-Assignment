# MOD-13 FIN — Payments, Payouts & Reconciliation: Task List

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 6 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 17 build tasks · 10 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema and ledger core → 2. Gateway and payments (with SUB) → 3. Settlement → 4. Incident and referral postings → 5. Payouts → 6. Refunds and reversals → 7. Reconciliation → 8. Exports and screens.

**Built in another slot:** FIN-T-01 (slot 3, with SUB), FIN-T-02 (slot 3, with SUB), FIN-T-03 (slot 3, with SUB), FIN-T-04 (slot 3, with SUB), FIN-T-08 (slot 10, with CMP), FIN-T-14 (slot 13, with OPS), FIN-T-17 (slot 13, with OPS).

## 2. Tasks

- [x] **FIN-T-01** *(build in slot 3 with SUB)* Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot): `payment`, `payment_event`, `refund`, `ledger_txn`, `ledger_line`, `payout`, `cook_bank`, `rider_liability`; insert-only triggers on ledger and `payment_event` — needs SUB-T-01
- [x] **FIN-T-02** *(build in slot 3 with SUB)* Ledger core: `post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy })` refuses unless Σ lines = 0; same key returns the first txn; `balance(account, partyId)`; `creditBalance(subscriberId)` — needs FIN-T-01, CORE-T-08
- [x] **FIN-T-03** *(build in slot 3 with SUB)* `PaymentGateway` interface (`createOrder`, `verifyWebhook`, `refund`) and `MockGateway` with a Pay / Fail page sending HMAC-signed callbacks; setting `fin.gateway = "MOCK"` — needs CORE-T-01
- [x] **FIN-T-04** *(build in slot 3 with SUB)* `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (amount recomputed from the purchase); `POST /payments/webhook/:gateway`: store every event, bad signature → 400 ignored, duplicate event → 200 no-op; success → one transaction: payment `SUCCEEDED`, `ADVANCE` txn, `sub.onPurchasePaid`; failure → `sub.onPurchaseFailed`, publish `subscription.paymentFailed`; `GET /payments/:id` — needs FIN-T-02, FIN-T-03
- [x] **FIN-T-05** Late success after the hold expired: re-hold each meal through `ord.holdMeal`; if all fit, activate; else full gateway refund and notify the subscriber — needs FIN-T-04, SUB-T-10
- [x] **FIN-T-06** Settlement: job `settleDay` (`fin.dailySettlementTime = 18:00`) and a `meal.statusChanged` listener for late finals; post `MEAL_CHARGE` (with `BACKUP_DIFF`), `NON_BILLABLE_CREDIT` or `TRIAL_COST` by `chg.billable`; key `<TYPE>:meal:<id>`; set `settled_at` — needs FIN-T-02, CHG-T-11
- [x] **FIN-T-07** Settings `fin.commissionPercent`, `fin.nonBillableMode = CREDIT`, `fin.dailySettlementTime`, `fin.payoutDay = MON`, `fin.payoutTime = 10:00`, `fin.gateway` — needs CORE-T-04
- [ ] **FIN-T-08** *(build in slot 10 with CMP)* Incident money: on `incident.decided` → `COMPENSATION` (billed meal), `COOK_EARNING_UNBILLED` (`FAILED` not cook fault), `rider_liability` (rider fault); on incident `CLOSED` with cook fault → `FAULT_DEDUCTION`; on `incident.faultChanged` → `REVERSAL` + new postings; compensation never reversed; deduction held while disputed — needs FIN-T-02, CMP-T-09
- [x] **FIN-T-09** `fin.postReferralReward(referralId, toUserId, amount)` → `REFERRAL_REWARD` txn — needs FIN-T-02
- [x] **FIN-T-10** Job `weeklyPayout` (Monday 10:00): per cook `carriedIn`, `earnings`, `deductions`, `net = max(0, …)`; `SKIPPED_ZERO` carries a negative balance; `POST /fin/payouts/:id/paid { reference }` → `PAYOUT` txn; publish `payout.created` — needs FIN-T-06
- [x] **FIN-T-11** Cook side: `GET /cook/payouts`, `/cook/payouts/:id` (breakdown by meal type, commission shown for information, deductions with incident links, net); `PUT /cook/bank` (masked view) — needs FIN-T-10
- [x] **FIN-T-12** `POST /fin/refunds { subscriberId, amountPaise }` (FINANCE): up to credit balance, against latest successful payments, gateway refund with key, `REFUND` txn on success — needs FIN-T-03
- [x] **FIN-T-13** `POST /fin/reversals { txnId, reason }` (FINANCE): negated lines, `reversal_of`, `created_by` — needs FIN-T-02
- [ ] **FIN-T-14** *(build in slot 13 with OPS)* Reconciliation R-0 to R-8 (`GET /fin/reconciliation?month`), each failure listing its transactions; job `monthEnd` (1st, 02:00) publishes `RECON_MISMATCH` on any failure — needs FIN-T-06 – T-13
- [x] **FIN-T-15** Reads and exports: `GET /me/money`, `GET /fin/ledger` (+CSV), `GET /fin/payouts` (+CSV), `GET /fin/rider-liability` — needs FIN-T-02
- [ ] **FIN-T-16** Screens FIN-S01 (payment status), FIN-S02 (my money), FIN-S03 (cook payouts, bank), FIN-S04 to S07 (ledger, payouts, month end, refunds) in the Ops app for FINANCE — needs FIN-T-15
- [ ] **FIN-T-17** *(build in slot 13 with OPS)* Tests in `fin.test.js` (Section 5), including the seeded month for FIN-AC-06 — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/fin/fin.test.js` unless the task says otherwise.

- [x] **FIN-AC-01** Signed success webhook → `ADVANCE` + subscription `ACTIVE`; failure → neither (FIN-T-04)
- [x] **FIN-AC-02** Delivered ₹100 meal → charge 11000; cook 10000, commission 1000 (FIN-T-06)
- [x] **FIN-AC-03** Skipped, paused, failed, unfulfilled → no charge; `NON_BILLABLE_CREDIT` 11000 each (FIN-T-06)
- [x] **FIN-AC-04** `CANCELLED_LATE` → `MEAL_CHARGE`, cook earns 10000 (FIN-T-06)
- [x] **FIN-AC-05** Week of 5 meals and one 10000 deduction → net 40000; breakdown lists both (FIN-T-10, T-11)
- [ ] **FIN-AC-06** Seeded month (deliveries, skips, late cancel, backup at ₹120, cook-fault late incident, rider-fault failed meal, trial, referral, payout, refund) → R-0 to R-8 pass to the paisa (FIN-T-14)
- [x] **FIN-AC-07** `UPDATE ledger_line` → error; reversal is a new txn with `reversal_of` (FIN-T-01, T-13)
- [x] **Extra** Same webhook twice → one `ADVANCE` (FIN-T-04)
- [x] **Extra** Late webhook after hold expired and cook full → full refund (FIN-T-05)
- [x] **Extra** Backup at ₹120 for a ₹100 meal → `BACKUP_DIFF` +2000, lines sum 0 (FIN-T-06)

## 4. Done When

- [ ] All FIN-AC tests pass; FIN-AC-06 balances every check to the paisa.
- [x] No ledger row can be updated or deleted.
- [x] No amount is ever taken from the app.
