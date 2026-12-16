# MOD-13 FIN — Payments, Payouts & Reconciliation: Specification

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer (pay, see credits); A2 Cook (see payouts); A4 Operations / finance view (**Q-30**) |
| Status | Draft |

## 1. Purpose

Handle every rupee in Dabba: advance payments, refunds and credits, compensation, 10% commission, weekly cook payouts and referral rewards. At month end, Shatakshi's books must tally to the rupee.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Collect advance payment | Choice of payment gateway (Section 8) |
| Ledger of every money movement | GST and invoicing (**Q-29**) |
| Per-meal settlement: cook earning and commission | Rider pay (Section 8) |
| Refunds and credits | Accounting tool export format (**Q-29**) |
| Compensation and fault deductions | |
| Weekly cook payout | |
| Month-end reconciliation | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-02 | Monthly subscription paid in advance |
| FR-15, FR-14, BR-02, D-03 | Pay only for meals received, except late cancellations |
| FR-24, BR-05 | Cook paid weekly `[02:27]` |
| FR-81, BR-10, D-04 | 10% commission on every meal `[03:21]` |
| FR-50, FR-51 | Compensation; cost to party at fault |
| FR-08 | Referral rewards |
| FR-80, NFR-02 | Month-end books tally to the rupee; every transaction traceable `[04:17]` |
| FR-82 | Flows: advance, refunds/credits, compensation, payouts, commission, referral rewards |
| C-3, C-4 | Backup cook price; price change vs advance payment |

## 4. Money Flows

| Flow | Trigger | Direction |
|---|---|---|
| Advance payment | Subscription purchase (SUB-WF-04) | Subscriber → Dabba |
| Meal charge | Meal is billable (MOD-05 Section 6) | Subscriber's advance → earned |
| Cook earning | Billable meal | Dabba owes cook |
| Commission | Billable meal, 10% (D-04) | Dabba keeps |
| Credit or refund | Meal not billable (skipped, paused, failed, unfulfilled) | Dabba → subscriber (**Q-13**) |
| Compensation | Incident (MOD-10) | Dabba → subscriber (**Q-24**) |
| Fault deduction | Cook at fault (MOD-10) | Cook's payout reduced |
| Referral reward | MOD-04 | Dabba → subscriber (**Q-08**) |
| Weekly payout | Payout day (**Q-17**) | Dabba → cook |
| Box charge (if any) | MOD-09 (**Q-21**) | Subscriber → Dabba |

## 5. Workflows

### FIN-WF-01 Collect advance payment
1. MOD-03 asks for payment of the subscription amount.
2. The payment goes through a gateway (not chosen, Section 8; methods not discussed).
3. On success: a ledger entry for the advance, and the subscription becomes `ACTIVE`. On failure: no subscription, capacity released, ops alert (MOD-12).
4. The payment result from the gateway is the source of truth, not the app screen.

### FIN-WF-02 Settle each meal
When a meal's outcome is final (delivered, late-cancelled, or not billable):
1. **Billable:** post meal charge = meal price (price snapshot, basis **Q-02**). Split into cook earning and 10% commission. Whether the cook gets 90% of their price, or the customer pays the cook's price + 10%, is **Q-16a**.
2. **Not billable:** post a credit or refund of that meal's price to the subscriber (**Q-13**).
3. **Late cancellation:** billable (D-03). Whether the cook is paid in full is **Q-12a**.
4. **Backup cook:** which cook is paid and at whose price is **Q-19a** (C-3). Until decided, the subscriber is charged their own subscription price and the backup cook's earning is recorded separately for finance to review.

### FIN-WF-03 Compensation and deductions
1. MOD-10 sends a decided incident.
2. Post compensation to the subscriber (form and amount **Q-24**).
3. If the cook is at fault, post a deduction against that cook's next payout (FR-51). Rider fault: **Q-48**. Other: Dabba's cost.

### FIN-WF-04 Weekly cook payout
1. On the payout day (**Q-17**), for each cook, payout = cook earnings for meals settled that week − fault deductions.
2. Whether there is a hold period for disputes is **Q-17**.
3. The cook sees the breakdown in the Cook app: meals, earnings, commission, deductions, net.
4. The payout is recorded when paid, with a payment reference.

### FIN-WF-05 Month-end reconciliation
For the month, the system produces totals that must balance exactly (to the paise in the ledger, shown to the rupee):

| Check | Must hold |
|---|---|
| R-1 | Advances received = meal charges + credits/refunds for non-billable meals + advance still unused at month end |
| R-2 | Meal charges = cook earnings + commission |
| R-3 | Cook earnings − fault deductions = cook payouts made + cook payouts still owed |
| R-4 | Compensation + referral rewards = Dabba's cost lines + fault deductions recovered |
| R-5 | Every ledger entry links back to its source (payment, meal, incident, referral, payout) |

1. Any check that does not balance is listed with the entries behind it.
2. Which reports finance needs and the export format are **Q-29**.

## 6. Data

### LedgerEntry
| Field | Notes |
|---|---|
| entryId | |
| type | `ADVANCE` \| `MEAL_CHARGE` \| `COOK_EARNING` \| `COMMISSION` \| `CREDIT` \| `REFUND` \| `COMPENSATION` \| `FAULT_DEDUCTION` \| `REFERRAL_REWARD` \| `PAYOUT` \| `BOX_CHARGE` |
| amountPaise | Whole paise, never floating point |
| party | Subscriber, cook, Dabba |
| sourceType, sourceId | Payment, meal, incident, referral, payout (R-5) |
| createdAt | |
| reversalOf | Entries are never edited; corrections are new entries |

### Payout
| Field | Notes |
|---|---|
| payoutId, cookId | |
| periodStart, periodEnd | Week (**Q-17**) |
| gross, commission, deductions, net | |
| status | `PENDING` \| `ON_HOLD` \| `PAID` |
| paymentReference | |

### SubscriberBalance
| Field | Notes |
|---|---|
| subscriberId | |
| creditBalance | If Q-13 chooses credit |

## 7. Business Rules

| ID | Rule | Ref |
|---|---|---|
| FIN-RL-01 | Commission is 10% of every billable meal. | FR-81, D-04 |
| FIN-RL-02 | Cooks are paid weekly. | FR-24, BR-05 |
| FIN-RL-03 | Non-billable meals are never charged. | FR-15 |
| FIN-RL-04 | Money is stored in whole paise; the rounding rule for 10% of an odd amount is **Q-51**. | NFR-02 |
| FIN-RL-05 | Ledger entries are never changed or deleted; mistakes are fixed with reversal entries. | NFR-02 |
| FIN-RL-06 | Every entry links to its source. | NFR-02 |
| FIN-RL-07 | A price change does not re-price money already paid until Q-16b is answered. | C-4 |

## 8. Edge Cases

| ID | Case | Handling |
|---|---|---|
| FIN-EC-01 | Payment succeeds at the gateway but the app never hears back | Gateway result is used; subscription activated from it |
| FIN-EC-02 | 10% of ₹85.50 is ₹8.55 (exact), but 10% of ₹83.35 is ₹8.335 (not a whole paisa) | Rounding per **Q-51**; the remainder is always posted somewhere, never lost |
| FIN-EC-03 | Cook's deductions are larger than the week's earnings | **Q-17**. Until decided, no negative payout; the rest is carried to the next week |
| FIN-EC-04 | Subscription ends with unused credit | Refund or keep: **Q-03, Q-13** |
| FIN-EC-05 | Meal settled in one month, payout in the next | Reconciliation shows it as "payout still owed" (R-3) |

## 9. Acceptance Criteria

| ID | Criterion |
|---|---|
| FIN-AC-01 | A successful payment creates an `ADVANCE` entry and activates the subscription; a failed one does neither. |
| FIN-AC-02 | A delivered meal creates a meal charge split into cook earning and 10% commission. |
| FIN-AC-03 | A skipped, paused, failed or unfulfilled meal creates no charge and a credit/refund entry instead. |
| FIN-AC-04 | A late-cancelled meal is charged. |
| FIN-AC-05 | A cook's weekly payout equals their week's earnings minus deductions, with a breakdown in the Cook app. |
| FIN-AC-06 | For a test month with deliveries, skips, late cancels, a backup, an incident and a referral, checks R-1 to R-5 all balance exactly. |
| FIN-AC-07 | No ledger entry can be edited; a correction appears as a new reversal entry. |

## 10. Open Questions

| ID | Question |
|---|---|
| Q-02 | Price basis |
| Q-03 | Mid-month cancel: refund or credit |
| Q-08 | Referral reward |
| Q-12a | Cook paid in full for late cancellations? |
| Q-13 | Refund or credit for meals not received |
| Q-16a | Commission from cook's price or added on top |
| Q-16b | Price change vs advance payment |
| Q-17 | Payout day, deductions, hold period |
| Q-19a | Backup cook payment |
| Q-24 | Compensation amounts |
| Q-29 | Reports, accounting export, GST, invoicing |
| Q-30 | Finance in Ops app or separate |
| Q-48 | Rider share of compensation cost |
| **Q-51** (new) | Rounding rule for commission and split amounts (round to paise or rupee; who gets the remainder)? |

## 11. Dependencies

Depends on MOD-02 (price), MOD-03 (subscriptions), MOD-05 (billable outcome), MOD-06 (meals). Used by MOD-04, MOD-09, MOD-10, MOD-12.

## 12. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6. This module handles money and bank details, so it carries the most controls.

| ID | Control | Ref |
|---|---|---|
| FIN-SEC-01 | Card and UPI details are never stored by Dabba. The payment gateway handles them; Dabba keeps only the gateway's reference or token. This keeps Dabba out of most card-security (PCI DSS) scope. | SEC-B10 |
| FIN-SEC-02 | A payment counts as successful only after the gateway confirms it server-to-server, with its signature checked. A "success" message from the app is never trusted. | SEC-B10 |
| FIN-SEC-03 | All amounts (subscription, meal charge, commission, refund, payout) are calculated on the server. | SEC-B10 |
| FIN-SEC-04 | Cook bank details are encrypted when stored and shown masked. Changes are logged. Whether bank accounts are verified is **Q-56**; whether a change needs a second approval is **Q-55**. | SEC-B04, Q-55, Q-56 |
| FIN-SEC-05 | Refunds, manual credits and payouts can be done only by the roles allowed, and every one is logged. Which need a second person's approval is **Q-55**. | SEC-B02, SEC-B07 |
| FIN-SEC-06 | Ledger entries are append-only (FIN-RL-05). | SEC-B07 |
| FIN-SEC-07 | Payment and refund calls carry a unique key, so a retry never charges or refunds twice. | SEC-B11 |
| FIN-SEC-08 | How long financial records must be kept is **Q-53**. | Q-53 |

## 13. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| Section 4 | The money-flow table (combines FR-82 with other FRs) |
| FIN-WF-02 step 4 | Charge the subscriber their own price for a backup meal; record the backup cook's earning separately (until Q-19a) |
| FIN-WF-05 | Reconciliation checks R-1 to R-5 |
| FIN-RL-04 | Store money in whole paise |
| FIN-RL-05 | Never edit ledger entries; correct with reversals |
| FIN-EC-03 | No negative payout; carry to next week (until Q-17) |
