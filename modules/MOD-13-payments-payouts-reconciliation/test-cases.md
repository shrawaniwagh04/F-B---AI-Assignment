# MOD-13 FIN — Payments, Payouts & Reconciliation: Test Cases

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Sources | [`spec.md`](spec.md) Sections 4, 5, 7, 8, 9, 12 · [`design.md`](design.md) Sections 2, 3, reconciliation checks, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/fin/fin.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper; `MockGateway` with signed callbacks |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `FIN-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). All money in integer paise; every ledger transaction must sum to 0.

**Price terms (D-08, D-09, D-19):** `P` cook price, `K = 10% of P` commission, `M = P + K` meal price, `B` backup cook's price.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | `P` = 10000 (₹100), so `K` = 1000, `M` = 11000 |
| `cookB` | Backup cook, `B` = 12000 (₹120) |
| `sub1` | Subscription to `cook1`, 5 meals Mon 2027-01-04 to Fri 2027-01-08, paid 55000 |
| `ref1`, `trial1` | A referrer and a trial user |
| `fin1` | `FINANCE`; `ops1` `OPS` |
| Clock | As stated per case; daily settlement 18:00, payout Monday 10:00 |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| FIN-TC-01 | Successful payment: advance and activation | FIN-AC-01, FIN-WF-01, FIN-SEC-02 | API | P1 | Pending subscription | Signed success webhook | One `ADVANCE` txn 55000; subscription `ACTIVE` |
| FIN-TC-02 | Failed payment: neither | FIN-AC-01, FIN-WF-01 step 3 | API | P1 | Pending subscription | Signed failure webhook | No `ADVANCE`; subscription not active; capacity released; `PAYMENT_FAILED` alert |
| FIN-TC-03 | Delivered meal split | FIN-AC-02, FIN-RL-01, D-09 | API | P1 | Mon meal `DELIVERED` | Run settlement 18:00 | `MEAL_CHARGE` 11000; cook earning 10000; commission 1000; txn sums to 0 |
| FIN-TC-04 | Non-billable meals credited, not charged | FIN-AC-03, FIN-RL-03, D-14, Until Q-13 | API | P1 | Meals `SKIPPED`, `PAUSED`, `FAILED`, `UNFULFILLED` | Settle | No `MEAL_CHARGE`; `NON_BILLABLE_CREDIT` 11000 for each; credit balance +44000 |
| FIN-TC-05 | Late-cancelled meal charged, cook paid in full | FIN-AC-04, D-03, D-11 | API | P1 | Meal `CANCELLED_LATE` | Settle | `MEAL_CHARGE` 11000; cook earns 10000 |
| FIN-TC-06 | Weekly payout = earnings − deductions | FIN-AC-05, FIN-WF-04, FIN-RL-02 | API | P1 | Week: 5 meals settled for `cook1`; one cook-fault deduction 10000 (dispute window closed) | Run payout Mon 10:00; `cook1`: `GET /cook/payouts/:id` | Net 40000; breakdown lists 5 meals, earnings 50000, commission shown, deduction 10000 |
| FIN-TC-07 | Month reconciliation balances | FIN-AC-06, FIN-WF-05 | API | P1 | Seeded month: deliveries, skips, late cancel, backup at ₹120, cook-fault late incident, rider-fault failed meal, trial, referral, payout, refund | `GET /fin/reconciliation?month=2027-01` | R-0 to R-8 all pass to the paisa |
| FIN-TC-08 | Ledger cannot be edited | FIN-AC-07, FIN-RL-05, FIN-SEC-06 | Unit | P1 | Any ledger line | `UPDATE` and `DELETE` | Both fail (trigger) |
| FIN-TC-09 | Correction by reversal | FIN-AC-07 | API | P1 | Wrong txn T | `POST /fin/reversals {txnId: T, reason}` | New txn with `reversal_of = T`, opposite lines; T unchanged; balances net to zero |

### 3.2 Rules, decisions and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| FIN-TC-10 | Backup cook paid own price; Dabba absorbs difference | D-19, FIN-WF-02 step 4 | API | P2 | Meal moved to `cookB`, delivered | Settle | Customer charged 11000; `cookB` earns 12000; `BACKUP_DIFF` 2000 as Dabba cost; txn sums to 0 |
| FIN-TC-11 | Compensation = full meal price | D-20, FIN-WF-03 | API | P2 | Cook-fault LATE decided | Read ledger | `COMPENSATION` 11000 to subscriber credit |
| FIN-TC-12 | Failed meal not refunded twice | FIN-WF-03, CMP design 5.4 | API | P2 | `FAILED`, rider fault | Settle and decide | One `NON_BILLABLE_CREDIT` 11000; no `COMPENSATION`; `rider_liability` memo row |
| FIN-TC-13 | Payment result from gateway, not app | FIN-EC-01, FIN-SEC-02 | API | P2 | Pending; app closed | Only the webhook arrives | Subscription `ACTIVE` |
| FIN-TC-14 | Unsigned webhook rejected | FIN-SEC-02 | API | P2 | — | Webhook with bad signature | 401/400; no ledger entry |
| FIN-TC-15 | Same webhook twice | FIN-SEC-07 | API | P2 | — | Send one success webhook twice | One `ADVANCE` |
| FIN-TC-16 | Late webhook after hold expired and cook full | plan extra | API | P2 | Hold expired, slot taken by another | Success webhook arrives | Full refund issued; no subscription activated |
| FIN-TC-17 | Rounding half-up, nothing lost | FIN-EC-02, FIN-RL-04, Until Q-51 | Unit | P3 | — | `commission(8335)`; `commission(8550)` | 834 and 855; `P + K = M` exactly each time |
| FIN-TC-18 | Negative week pays 0 and carries forward | FIN-EC-03, Until Q-17 | API | P3 | Week earnings 10000, deductions 25000 | Run payout; next week earnings 30000 | Week 1 pays 0, carries −15000; week 2 pays 15000 |
| FIN-TC-19 | Deduction waits for the dispute window | Until Q-17 | API | P3 | Cook-fault decided Sun 20:00 | Run payout Mon 10:00 | Deduction not in this payout; in next week's |
| FIN-TC-20 | Settled this month, paid next month | FIN-EC-05 | API | P2 | Meals settled Fri 29 Jan; payout Mon 1 Feb | Reconcile January | R-3 shows them as owed to cooks at month end |
| FIN-TC-21 | Credit used first on next purchase | Until Q-13 | API | P3 | `sub1` credit 44000; renews for 110000 | `POST /subscriptions/:id/renew` | Checkout amount 66000; credit 0 |
| FIN-TC-22 | Finance refunds credit to payment method | Until Q-13, FIN-SEC-05 | API | P3 | `sub1` credit 44000 | `POST /fin/refunds {subscriberId, amountPaise: 44000}` | Refund txn; credit 0; gateway refund called once |
| FIN-TC-23 | Refund more than credit refused | FIN-SEC-05 | API | P2 | Credit 44000 | Refund 50000 | 422 |
| FIN-TC-24 | Referral reward posted | PRM-RL-03 | API | P2 | Referral qualifies | Read ledger | `REFERRAL_REWARD` 10000 to `ref1`, links to referral |
| FIN-TC-25 | Trial meal cost borne by Dabba | Until Q-06 | API | P3 | Trial meal delivered | Settle | Cook earns 10000; trial cost line 10000; subscriber charged 0 |
| FIN-TC-26 | Price change does not re-price paid meals | FIN-RL-07, D-12 | API | P2 | `cook1` changes price mid-month to ₹120 | Settle remaining January meals | Still 11000 per meal |
| FIN-TC-27 | Every entry links to its source | FIN-RL-06, R-5 | Unit | P2 | Seeded month | Check every txn | Each has `source_type` and existing `source_id` |
| FIN-TC-28 | Unsettled meals listed | R-8 | API | P2 | One meal still `OUT_FOR_DELIVERY` at 18:00 | Settle; reconcile | Meal not settled; listed under R-8 |
| FIN-TC-29 | Settlement runs once per meal | R-8, DESIGN `job_run` | Unit | P2 | — | Run settlement twice | One settlement txn per meal |
| FIN-TC-30 | Payout marked paid with reference | FIN-WF-04 step 4 | API | P2 | Payout due | `POST /fin/payouts/:id/paid {reference: "UTR123"}` | Status paid, reference stored; owed to cook reduced |
| FIN-TC-31 | CSV exports | Until Q-29 | API | P3 | — | `GET /fin/ledger?format=csv`, payouts CSV, reconciliation CSV | `text/csv`; amounts in rupees with 2 decimals; row counts match |
| FIN-TC-32 | Subscriber money view | design Section 6 | API | P2 | After FIN-TC-04 | `sub1`: `GET /me/money` | Paid, credit balance, history and outcome per meal |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| FIN-TC-33 | No card or UPI details stored | FIN-SEC-01 | Unit | P2 | Search the schema and stored payment rows | Only gateway reference or token |
| FIN-TC-34 | Amounts from the app ignored | FIN-SEC-03 | API | P2 | Send `amountPaise` in subscribe, refund and payout calls where not allowed | Server values used; extra fields ignored or 400 |
| FIN-TC-35 | Bank details shown masked | FIN-SEC-04 | API | P2 | `cook1`: `PUT /cook/bank`; read back; `fin1` reads payout | Last 4 digits only in every response |
| FIN-TC-36 | Only finance moves money by hand | FIN-SEC-05 | API | P2 | `ops1`, `cook1`, `sub1` call `/fin/refunds`, `/fin/reversals`, `/fin/payouts/:id/paid` | 403 each |
| FIN-TC-37 | Hand actions record who | FIN-SEC-05 (essentials only) | Unit | P2 | After FIN-TC-09, FIN-TC-22, FIN-TC-30 | Each txn has `created_by = fin1` and reason or reference |
| FIN-TC-38 | Cook sees only own payouts | SEC-B02 | API | P2 | `cookB` reads `cook1`'s payout | 403/404 |
| FIN-TC-39 | Refund retry does not refund twice | FIN-SEC-07 | Conc | P2 | Send the same refund request (same key) twice at once | One refund |

## 4. Coverage

| AC | Test cases |
|---|---|
| FIN-AC-01 | FIN-TC-01, FIN-TC-02 |
| FIN-AC-02 | FIN-TC-03 |
| FIN-AC-03 | FIN-TC-04 |
| FIN-AC-04 | FIN-TC-05 |
| FIN-AC-05 | FIN-TC-06 |
| FIN-AC-06 | FIN-TC-07 |
| FIN-AC-07 | FIN-TC-08, FIN-TC-09 |

## 5. Not Tested

| Item | Why |
|---|---|
| Bank detail encryption (FIN-SEC-04) | Encryption at rest out of scope (DESIGN.md Section 8); masking is tested |
| Second approval (Q-55), bank verification (Q-56) | Defaults: none |
| GST and invoices (Q-29), retention (Q-53) | Not designed; need client input |
| Real gateway | Not chosen; `MockGateway` only |
