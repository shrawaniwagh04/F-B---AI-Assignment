# MOD-13 FIN — Payments, Payouts & Reconciliation: Design

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Every money movement is a **balanced double-entry transaction** in an append-only ledger, linked to its source (payment, meal, incident, referral, payout). Advance payments come in through a gateway adapter (a mock gateway until one is chosen). A daily job settles each meal's final outcome. A weekly job builds cook payouts from what each cook is owed, and finance marks them paid. A month-end report runs checks R-0 to R-8. They must all balance exactly.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| FIN-WF-02 step 1 (Q-02, Q-16a) | D-08 per meal × days; D-09 commission **on top**, cook gets 100% | Meal charge `M = P + K`, `K = 10% of P`; cook earns `P` |
| FIN-WF-02 step 3 (Q-12a) | D-11: cook paid in full for late cancellation | `CANCELLED_LATE` settles like a delivered meal |
| FIN-WF-02 step 4 (Q-19a, C-3) | D-19: customer pays original price; backup cook paid own price; Dabba absorbs difference | Backup line `BACKUP_DIFF = P − B` (Dabba's gain or cost) |
| FIN-RL-07 (Q-16b, C-4) | D-12: new price from next month | Meals carry frozen prices; nothing is re-priced |
| FIN-WF-03 step 2 (Q-24) | D-20: full refund of that meal | `COMPENSATION = M` |
| (new) | D-14: no backup → refund for that meal | `UNFULFILLED` → non-billable credit of `M` |

## 3. Interim Defaults

| Q | Default | Setting |
|---|---|---|
| Q-13 | Non-billable meals and compensation go to the subscriber's **Dabba credit**, which is used first on the next purchase. Finance can refund credit to the original payment method | `fin.nonBillableMode = "CREDIT"` |
| Q-17 | Payout every Monday 10:00 for everything owed up to Sunday 23:59. Fault deductions are posted only once the dispute window has closed or the dispute is resolved, so no hold is needed. A balance of 0 or less pays nothing and carries forward | `fin.payoutDay = "MON"`, `fin.payoutTime = "10:00"` |
| Q-29 | Month-end checks on screen; CSV export of ledger, payouts and the month summary. No GST or invoices | — |
| Q-30 | Finance screens live in the Ops app | — |
| Q-48 | Rider fault: memo row in `rider_liability`; Dabba pays | — |
| Q-51 | Round half-up to the paisa; whole-rupee cook prices make the 10% exact | — |
| Q-55, Q-56 | No second approval; bank accounts not verified | — |
| Gateway (Section 8 of requirements) | `PaymentGateway` adapter; `MockGateway` with signed callbacks for dev and tests | `fin.gateway = "MOCK"` |
| Payout transfer | Finance pays by bank transfer outside Dabba and records the reference | — |

## 4. Data Model

```sql
CREATE TABLE payment (
  id                 INTEGER PRIMARY KEY,
  purchase_id        INTEGER NOT NULL REFERENCES subscription_purchase(id),
  gateway            TEXT NOT NULL,
  gateway_order_id   TEXT UNIQUE,
  gateway_payment_id TEXT UNIQUE,
  amount_paise       INTEGER NOT NULL CHECK (amount_paise > 0),
  status             TEXT NOT NULL CHECK (status IN ('CREATED','SUCCEEDED','FAILED','REFUNDED','PARTIALLY_REFUNDED')),
  idempotency_key    TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE payment_event (                     -- raw gateway callbacks, insert only
  id INTEGER PRIMARY KEY, payment_id INTEGER, gateway_event_id TEXT UNIQUE,
  type TEXT NOT NULL, body_json TEXT NOT NULL, signature_ok INTEGER NOT NULL, received_at TEXT NOT NULL
);
CREATE TABLE refund (
  id INTEGER PRIMARY KEY, subscriber_id INTEGER NOT NULL, payment_id INTEGER NOT NULL REFERENCES payment(id),
  amount_paise INTEGER NOT NULL, gateway_refund_id TEXT, idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('REQUESTED','SUCCEEDED','FAILED')),
  requested_by INTEGER NOT NULL, created_at TEXT NOT NULL
);

CREATE TABLE ledger_txn (                        -- insert only
  id            INTEGER PRIMARY KEY,
  type          TEXT NOT NULL CHECK (type IN ('ADVANCE','MEAL_CHARGE','NON_BILLABLE_CREDIT','COOK_EARNING_UNBILLED',
                   'TRIAL_COST','COMPENSATION','FAULT_DEDUCTION','REFERRAL_REWARD','PAYOUT','REFUND','BOX_CHARGE','REVERSAL')),
  source_type   TEXT NOT NULL,                   -- PAYMENT | MEAL | INCIDENT | REFERRAL | PAYOUT | REFUND
  source_id     INTEGER NOT NULL,
  reversal_of   INTEGER REFERENCES ledger_txn(id),
  idempotency_key TEXT NOT NULL UNIQUE,          -- e.g. 'MEAL_CHARGE:meal:9812'
  created_at    TEXT NOT NULL,
  created_by    INTEGER REFERENCES user(id)
);
CREATE TABLE ledger_line (                       -- insert only; Σ amount per txn = 0
  id            INTEGER PRIMARY KEY,
  txn_id        INTEGER NOT NULL REFERENCES ledger_txn(id),
  account       TEXT NOT NULL,                   -- see 4.1
  party_id      INTEGER,                         -- subscriber or cook for party accounts
  amount_paise  INTEGER NOT NULL                 -- debit > 0, credit < 0
);
CREATE INDEX ledger_line_acct ON ledger_line(account, party_id);
-- triggers block UPDATE/DELETE on ledger_txn and ledger_line (FIN-RL-05)

CREATE TABLE payout (
  id              INTEGER PRIMARY KEY,
  cook_id         INTEGER NOT NULL REFERENCES cook_profile(user_id),
  period_start    TEXT NOT NULL, period_end TEXT NOT NULL,
  earnings_paise  INTEGER NOT NULL,              -- earned in period
  deductions_paise INTEGER NOT NULL,             -- deducted in period
  carried_in_paise INTEGER NOT NULL,             -- balance before the period
  net_paise       INTEGER NOT NULL,              -- amount to pay (≥ 0)
  status          TEXT NOT NULL CHECK (status IN ('PENDING','PAID','SKIPPED_ZERO')),
  payment_reference TEXT, paid_at TEXT, paid_by INTEGER REFERENCES user(id),
  UNIQUE (cook_id, period_start)
);

CREATE TABLE cook_bank (
  cook_id INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
  account_name TEXT NOT NULL, account_number TEXT NOT NULL, ifsc TEXT NOT NULL,
  updated_at TEXT NOT NULL, updated_by INTEGER NOT NULL
);

CREATE TABLE rider_liability (                   -- memo only (Q-48)
  id INTEGER PRIMARY KEY, rider_id INTEGER NOT NULL, incident_id INTEGER NOT NULL UNIQUE,
  amount_paise INTEGER NOT NULL, created_at TEXT NOT NULL, reversed_at TEXT
);
```

### 4.1 Accounts

| Account | Kind | Meaning |
|---|---|---|
| `CASH` | asset | Money at the gateway / bank |
| `SUB_ADVANCE` (per subscriber) | liability | Prepaid lunches not yet settled |
| `SUB_CREDIT` (per subscriber) | liability | Dabba credit balance |
| `COOK_PAYABLE` (per cook) | liability | Owed to the cook |
| `REV_COMMISSION` | income | 10% commission |
| `BACKUP_DIFF` | income (−) / cost (+) | D-19 difference |
| `EXP_COMPENSATION`, `EXP_TRIAL`, `EXP_REFERRAL`, `EXP_FAILED_MEAL` | cost | Dabba's costs |
| `REC_FAULT` | contra-cost | Fault deductions recovered from cooks |

### 4.2 Postings (P = original cook price, K = commission, M = P + K, B = price of the cook who made it)

| Txn | Trigger | Lines (Dr +, Cr −) |
|---|---|---|
| `ADVANCE` | Payment succeeded (gross G, credit used C, cash D) | CASH +D · SUB_CREDIT +C · SUB_ADVANCE −G |
| `MEAL_CHARGE` | Meal final and billable (`DELIVERED`, `CANCELLED_LATE`) | SUB_ADVANCE +M · COOK_PAYABLE(cook) −B · REV_COMMISSION −K · BACKUP_DIFF +(B − P) |
| `NON_BILLABLE_CREDIT` | `SKIPPED`, `PAUSED`, `FAILED`, `UNFULFILLED`, `CANCELLED_BY_OPS` | SUB_ADVANCE +M · SUB_CREDIT −M |
| `COOK_EARNING_UNBILLED` | `FAILED` with fault ≠ COOK (MOD-10) | EXP_FAILED_MEAL +B · COOK_PAYABLE −B |
| `TRIAL_COST` | Trial meal `DELIVERED` | EXP_TRIAL +B · COOK_PAYABLE −B |
| `COMPENSATION` | Incident decided on a billed meal | EXP_COMPENSATION +M · SUB_CREDIT −M |
| `FAULT_DEDUCTION` | Cook-fault incident `CLOSED` (no dispute, or upheld) | COOK_PAYABLE +X · REC_FAULT −X |
| `REFERRAL_REWARD` | MOD-04 | EXP_REFERRAL +R · SUB_CREDIT −R |
| `PAYOUT` | Payout marked paid | COOK_PAYABLE +N · CASH −N |
| `REFUND` | Finance refunds credit to the payment method | SUB_CREDIT +A · CASH −A |
| `REVERSAL` | Correction | Negated lines of the original, `reversal_of` set |

Example (₹100 cook, backup cook ₹120): M = 11000, K = 1000. Charge: SUB_ADVANCE +11000, COOK_PAYABLE(backup) −12000, REV_COMMISSION −1000, BACKUP_DIFF +2000. Sum 0. Dabba nets ₹1,000 − ₹2,000 = −₹1,000 on that meal.

## 5. Logic

### 5.1 Advance payment (FIN-WF-01)
1. `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (from MOD-03). The amount is recomputed from the purchase on the server. Same key → same payment row.
2. `gateway.createOrder` → checkout data for the app.
3. `POST /payments/webhook/:gateway`: verify the signature (`signature_ok = 0` → stored, ignored, 400). Duplicate `gateway_event_id` → 200, no-op. On `payment.succeeded`: one transaction → payment `SUCCEEDED`, post `ADVANCE`, `sub.onPurchasePaid` (FIN-AC-01, FIN-EC-01). On `payment.failed`: `sub.onPurchaseFailed`, publish `subscription.paymentFailed`.
4. The app's return screen polls status; it never reports success itself (FIN-SEC-02).

`PaymentGateway` interface: `createOrder(amount, key)`, `verifyWebhook(headers, rawBody)`, `refund(paymentId, amount, key)`. `MockGateway` shows a page with **Pay** / **Fail** buttons that send an HMAC-signed callback.

### 5.2 Settle meals (FIN-WF-02)
Job `settleDay` at 18:00 for today, and a listener for meals that become final later (rider synced late):
- For each meal with a final status and `settled_at` NULL: post the txn from 4.2 by `chg.billable(meal)`, with idempotency key `<TYPE>:meal:<id>`, set `meal.settled_at`. `FAILED` gets `NON_BILLABLE_CREDIT` now; `COOK_EARNING_UNBILLED` follows on the incident decision.
- Trial meals: `TRIAL_COST` if delivered, nothing otherwise.
- Meals not final by 18:00 (rider unsynced) stay unsettled and appear in R-8 until they are.

### 5.3 Incidents (FIN-WF-03)
On `incident.decided`: `COMPENSATION` if the meal was billed; `COOK_EARNING_UNBILLED` for a `FAILED` meal not at cook fault; `rider_liability` row for rider fault. On incident `CLOSED` with fault COOK: `FAULT_DEDUCTION` (amount from MOD-10). On `incident.faultChanged`: `REVERSAL` of the old deduction or earning lines and new postings; customer compensation is never reversed.

### 5.4 Weekly payout (FIN-WF-04)
Job `weeklyPayout` (Monday 10:00), per cook, for the week Mon 00:00 – Sun 23:59:
```
carriedIn  = −(COOK_PAYABLE balance before period_start)     // owed at start (≥ 0 owed, < 0 negative carry)
earnings   = credits to COOK_PAYABLE in period (MEAL_CHARGE, TRIAL_COST, COOK_EARNING_UNBILLED)
deductions = debits from FAULT_DEDUCTION in period
net        = max(0, carriedIn + earnings − deductions − unpaid PENDING payouts)
```
`net = 0` → `SKIPPED_ZERO` (a negative balance carries automatically, FIN-EC-03). Else `PENDING`. Finance pays outside Dabba, then `POST /fin/payouts/:id/paid { reference }` → `PAYOUT` txn, status `PAID`. The cook sees the breakdown: meals by type, earnings, commission paid by customers on their meals (for information; not deducted), deductions with incident links, net (FIN-AC-05).

### 5.5 Month-end reconciliation (FIN-WF-05)
`GET /fin/reconciliation?month=YYYY-MM` (also run by job `monthEnd` on the 1st; any failure raises `RECON_MISMATCH`). All sums in paise; displayed in rupees.

| Check | Must hold |
|---|---|
| R-0 | Every `ledger_txn` has lines summing to 0 |
| R-1 | Opening `SUB_ADVANCE` + advances in month = meal charges + non-billable credits + closing `SUB_ADVANCE` (unused advance) |
| R-2 | Meal charges (M) = cook earnings on billed meals (B) + commission (K) − backup difference (B − P) |
| R-3 | Opening owed to cooks + all cook earnings − fault deductions = payouts paid + closing owed to cooks |
| R-4 | Compensation + referral rewards + trial cost + failed-meal pay + backup difference − fault recovered = Dabba net cost line, and each cost line links to its source |
| R-5 | Every txn's `source_type/source_id` exists (no orphans) |
| R-6 | Opening credit + credits issued − credits used − refunds = closing `SUB_CREDIT` |
| R-7 | `CASH` movement = successful payments − refunds − payouts (matched against gateway records) |
| R-8 | Every meal of the month with a final status has exactly one settlement txn; unsettled meals are listed |

A failing check lists the transactions behind it. R-6 to R-8 are design additions to the spec's R-1 to R-5.

### 5.6 Credit and refunds
- `fin.creditBalance(subscriberId)` = −(Σ `SUB_CREDIT` lines). MOD-03 uses it in quotes.
- `POST /fin/refunds { subscriberId, amountPaise }` (FINANCE): up to the credit balance, against the subscriber's latest successful payment(s); gateway refund with idempotency key; on success post `REFUND` (FIN-SEC-07).

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `POST /payments/webhook/:gateway` | gateway (signature) | raw | 200 |
| `GET /payments/:id` | SUBSCRIBER (own) | — | status |
| `GET /me/money` | SUBSCRIBER | — | paid, credit balance, credit history, per-meal outcomes |
| `GET /cook/payouts` · `/cook/payouts/:id` | COOK | — | list / breakdown |
| `PUT /cook/bank` | COOK | bank fields | masked view (last 4 digits) |
| `GET /fin/ledger` | FINANCE | `from, to, type, account, party` | lines; `?format=csv` |
| `GET /fin/payouts` | FINANCE | `week, status` | list; CSV |
| `POST /fin/payouts/:id/paid` | FINANCE | `{ reference }` | payout |
| `POST /fin/refunds` | FINANCE | `{ subscriberId, amountPaise }` | refund |
| `POST /fin/reversals` | FINANCE | `{ txnId, reason }` | reversal txn |
| `GET /fin/reconciliation` | FINANCE | `month` | checks R-0 to R-8; CSV |
| `GET /fin/rider-liability` | FINANCE, OPS | `month` | memo list |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| Listen | `meal.statusChanged` (late finals), `incident.decided`, `incident.faultChanged`, incident closed, referral reward call from MOD-04 |
| `subscription.paymentFailed`, `payout.created` | To SUB / OPS |
| Job `settleDay` | 18:00 daily |
| Job `weeklyPayout` | Monday 10:00 |
| Job `monthEnd` | 1st of month 02:00 |

Settings: `fin.commissionPercent = 10`, `fin.nonBillableMode`, `fin.dailySettlementTime`, `fin.payoutDay`, `fin.payoutTime`, `fin.gateway`.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| FIN-S01 | Customer | Payment / status | Gateway checkout, "Confirming payment…" |
| FIN-S02 | Customer | My money | Paid this month, Dabba credit, history (skips, refunds, compensation, referral) |
| FIN-S03 | Cook | Payouts | Weekly list; breakdown; bank details (masked) |
| FIN-S04 | Ops (finance) | Ledger | Filter, CSV export, reverse with reason |
| FIN-S05 | Ops (finance) | Payouts | Week's payouts, mark paid with reference, CSV |
| FIN-S06 | Ops (finance) | Month end | R-0 to R-8 with pass/fail and drill-down |
| FIN-S07 | Ops (finance) | Refunds | Subscriber credit, refund to payment method |

## 9. Security

| Spec control | Design |
|---|---|
| FIN-SEC-01 | Card and UPI details stay at the gateway; only gateway ids are stored |
| FIN-SEC-02 | Success only from signed webhook; invalid signatures stored and ignored |
| FIN-SEC-03 | All amounts from server data (purchase, meal prices, incident) |
| FIN-SEC-05 | Refund, reversal, payout-paid routes are `FINANCE` only, with `created_by` |
| FIN-SEC-06 | Ledger tables insert only by triggers |
| FIN-SEC-07 | Idempotency keys on payments, refunds and every txn |
| FIN-SEC-04 | Bank details shown masked except to finance; encryption at rest is out of this design (known gap) |

## 10. Acceptance Criteria → Tests

| AC | Test (`fin.test.js`) |
|---|---|
| FIN-AC-01 | Signed success webhook → `ADVANCE` + subscription `ACTIVE`; failure → neither |
| FIN-AC-02 | Delivered ₹100 meal → charge 11000 split cook 10000, commission 1000 |
| FIN-AC-03 | Skipped, paused, failed, unfulfilled → no `MEAL_CHARGE`; `NON_BILLABLE_CREDIT` 11000 each |
| FIN-AC-04 | `CANCELLED_LATE` → `MEAL_CHARGE`, cook earns 10000 |
| FIN-AC-05 | Week with 5 meals and one 10000 deduction → net 40000; breakdown lists both |
| FIN-AC-06 | Seeded month: deliveries, skips, late cancel, backup at ₹120, cook-fault late incident, failed meal (rider fault), trial, referral, payout, refund → R-0 to R-8 all pass to the paisa |
| FIN-AC-07 | `UPDATE ledger_line` → error; reversal creates new txn with `reversal_of` |
| extra | Same webhook twice → one `ADVANCE` |
| extra | Late webhook after hold expired and cook full → full refund issued |

## 11. Open Items

Q-13, Q-17, Q-29, Q-30, Q-48, Q-51, Q-55, Q-56 use defaults. Payment gateway, payout transfer method, GST and invoicing need client decisions.
