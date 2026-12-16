# MOD-13 FIN — Payments, Payouts & Reconciliation: Build Plan

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

A balanced, append-only double-entry ledger for every money movement, linked to its source. Advance payments through a gateway adapter (mock gateway with signed callbacks until one is chosen). Daily settlement of each meal's outcome, incident money, referral rewards, weekly cook payouts, refunds of credit, reversals, and a month-end report whose checks R-0 to R-8 must balance to the paisa.

Follows v0.3: meal charge `M = P + K`, `K = 10% of P`, cook earns `P` (D-08, D-09); late cancel billed and cook paid in full (D-11); backup cook paid own price, Dabba absorbs the difference (D-19); full refund on late, wrong or missing (D-20); unfulfilled meal refunded (D-14).

**Split build:** FIN-T-01 to FIN-T-04 are built **with MOD-03** (SUB needs payment and credit balance). The rest is built in this module's normal slot (after ORD).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-03 SUB | `subscription_purchase`, `onPurchasePaid`, `onPurchaseFailed` |
| MOD-05 CHG | `chg.billable(meal)` |
| MOD-06 ORD | Meal final statuses, frozen prices, `settled_at` |
| CORE-T-08 | `core/money.js` (paise, half-up rounding) |
| Later | MOD-10 CMP events for FIN-T-08; MOD-04 PRM for FIN-T-09 |

## 3. Build Order

1. Schema and ledger core → 2. Gateway and payments (with SUB) → 3. Settlement → 4. Incident and referral postings → 5. Payouts → 6. Refunds and reversals → 7. Reconciliation → 8. Exports and screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| FIN-T-01 | Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot): `payment`, `payment_event`, `refund`, `ledger_txn`, `ledger_line`, `payout`, `cook_bank`, `rider_liability`; insert-only triggers on ledger and `payment_event` | `server/migrations/013_fin.sql` | design 4, FIN-RL-05, FIN-SEC-06 | SUB-T-01 |
| FIN-T-02 | Ledger core: `post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy })` refuses unless Σ lines = 0; same key returns the first txn; `balance(account, partyId)`; `creditBalance(subscriberId)` | `modules/fin/ledger.js` | FIN-RL-04, -05, -06, FIN-SEC-07 | FIN-T-01, CORE-T-08 |
| FIN-T-03 | `PaymentGateway` interface (`createOrder`, `verifyWebhook`, `refund`) and `MockGateway` with a Pay / Fail page sending HMAC-signed callbacks; setting `fin.gateway = "MOCK"` | `server/src/core/payments/` | design 5.1, FIN-SEC-01 | CORE-T-01 |
| FIN-T-04 | `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (amount recomputed from the purchase); `POST /payments/webhook/:gateway`: store every event, bad signature → 400 ignored, duplicate event → 200 no-op; success → one transaction: payment `SUCCEEDED`, `ADVANCE` txn, `sub.onPurchasePaid`; failure → `sub.onPurchaseFailed`, publish `subscription.paymentFailed`; `GET /payments/:id` | `modules/fin/payments.js` | FIN-WF-01, FIN-EC-01, FIN-SEC-02, -03 | FIN-T-02, FIN-T-03 |
| FIN-T-05 | Late success after the hold expired: re-hold each meal through `ord.holdMeal`; if all fit, activate; else full gateway refund and notify the subscriber | `payments.js` | design 5.4 (SUB) | FIN-T-04, SUB-T-10 |
| FIN-T-06 | Settlement: job `settleDay` (`fin.dailySettlementTime = 18:00`) and a `meal.statusChanged` listener for late finals; post `MEAL_CHARGE` (with `BACKUP_DIFF`), `NON_BILLABLE_CREDIT` or `TRIAL_COST` by `chg.billable`; key `<TYPE>:meal:<id>`; set `settled_at` | `modules/fin/settle.js` | FIN-WF-02, FIN-RL-01, -03, D-11, D-14, D-19 | FIN-T-02, CHG-T-11 |
| FIN-T-07 | Settings `fin.commissionPercent`, `fin.nonBillableMode = CREDIT`, `fin.dailySettlementTime`, `fin.payoutDay = MON`, `fin.payoutTime = 10:00`, `fin.gateway` | `server/seed/settings.js` | Q-13, Q-17 defaults | CORE-T-04 |
| FIN-T-08 | Incident money: on `incident.decided` → `COMPENSATION` (billed meal), `COOK_EARNING_UNBILLED` (`FAILED` not cook fault), `rider_liability` (rider fault); on incident `CLOSED` with cook fault → `FAULT_DEDUCTION`; on `incident.faultChanged` → `REVERSAL` + new postings; compensation never reversed; deduction held while disputed | `modules/fin/incidents.js` | FIN-WF-03, D-20, BR-07, Q-48 default | FIN-T-02, CMP-T-09 |
| FIN-T-09 | `fin.postReferralReward(referralId, toUserId, amount)` → `REFERRAL_REWARD` txn | `modules/fin/rewards.js` | FR-08, PRM-RL-03 | FIN-T-02 |
| FIN-T-10 | Job `weeklyPayout` (Monday 10:00): per cook `carriedIn`, `earnings`, `deductions`, `net = max(0, …)`; `SKIPPED_ZERO` carries a negative balance; `POST /fin/payouts/:id/paid { reference }` → `PAYOUT` txn; publish `payout.created` | `modules/fin/payouts.js` | FIN-WF-04, FIN-RL-02, FIN-EC-03, Q-17 default | FIN-T-06 |
| FIN-T-11 | Cook side: `GET /cook/payouts`, `/cook/payouts/:id` (breakdown by meal type, commission shown for information, deductions with incident links, net); `PUT /cook/bank` (masked view) | `payouts.js` | FR-24, FIN-SEC-04 | FIN-T-10 |
| FIN-T-12 | `POST /fin/refunds { subscriberId, amountPaise }` (FINANCE): up to credit balance, against latest successful payments, gateway refund with key, `REFUND` txn on success | `modules/fin/refunds.js` | Q-13 default, FIN-SEC-05, -07 | FIN-T-03 |
| FIN-T-13 | `POST /fin/reversals { txnId, reason }` (FINANCE): negated lines, `reversal_of`, `created_by` | `ledger.js` | FIN-RL-05 | FIN-T-02 |
| FIN-T-14 | Reconciliation R-0 to R-8 (`GET /fin/reconciliation?month`), each failure listing its transactions; job `monthEnd` (1st, 02:00) publishes `RECON_MISMATCH` on any failure | `modules/fin/recon.js` | FIN-WF-05, FR-80, NFR-02, FIN-EC-05 | FIN-T-06 – T-13 |
| FIN-T-15 | Reads and exports: `GET /me/money`, `GET /fin/ledger` (+CSV), `GET /fin/payouts` (+CSV), `GET /fin/rider-liability` | `modules/fin/routes.js` | Q-29 default | FIN-T-02 |
| FIN-T-16 | Screens FIN-S01 (payment status), FIN-S02 (my money), FIN-S03 (cook payouts, bank), FIN-S04 to S07 (ledger, payouts, month end, refunds) in the Ops app for FINANCE | `web/src/customer/money/`, `web/src/cook/payouts/`, `web/src/ops/finance/` | design 8, Q-30 default | FIN-T-15 |
| FIN-T-17 | Tests in `fin.test.js` (Section 5), including the seeded month for FIN-AC-06 | `modules/fin/fin.test.js` | FIN-AC-01 – 07 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| FIN-AC-01 | Signed success webhook → `ADVANCE` + subscription `ACTIVE`; failure → neither | FIN-T-04 |
| FIN-AC-02 | Delivered ₹100 meal → charge 11000; cook 10000, commission 1000 | FIN-T-06 |
| FIN-AC-03 | Skipped, paused, failed, unfulfilled → no charge; `NON_BILLABLE_CREDIT` 11000 each | FIN-T-06 |
| FIN-AC-04 | `CANCELLED_LATE` → `MEAL_CHARGE`, cook earns 10000 | FIN-T-06 |
| FIN-AC-05 | Week of 5 meals and one 10000 deduction → net 40000; breakdown lists both | FIN-T-10, T-11 |
| FIN-AC-06 | Seeded month (deliveries, skips, late cancel, backup at ₹120, cook-fault late incident, rider-fault failed meal, trial, referral, payout, refund) → R-0 to R-8 pass to the paisa | FIN-T-14 |
| FIN-AC-07 | `UPDATE ledger_line` → error; reversal is a new txn with `reversal_of` | FIN-T-01, T-13 |
| extra | Same webhook twice → one `ADVANCE` | FIN-T-04 |
| extra | Late webhook after hold expired and cook full → full refund | FIN-T-05 |
| extra | Backup at ₹120 for a ₹100 meal → `BACKUP_DIFF` +2000, lines sum 0 | FIN-T-06 |

## 6. Settings

| Key | Default |
|---|---|
| `fin.commissionPercent` | 10 |
| `fin.nonBillableMode` | `CREDIT` |
| `fin.dailySettlementTime` | `18:00` |
| `fin.payoutDay`, `fin.payoutTime` | `MON`, `10:00` |
| `fin.gateway` | `MOCK` |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-13 | Credit to Dabba balance; finance can refund on request |
| Q-17 | Weekly Monday; negative carries forward |
| Q-29 | On-screen checks and CSV; no GST or invoices |
| Q-48 | Rider liability is a memo; Dabba pays |
| Q-51 | Half-up to the paisa |
| Q-55, Q-56 | No second approval; bank details not verified |
| Gateway | Mock only; real gateway, payout transfer method, GST need client decisions |
| FIN-SEC-04 | Encryption at rest for bank details is out of this design (known gap) |

## 8. Done When

- All FIN-AC tests pass; FIN-AC-06 balances every check to the paisa.
- No ledger row can be updated or deleted.
- No amount is ever taken from the app.
