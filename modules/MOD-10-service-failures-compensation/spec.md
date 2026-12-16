# MOD-10 CMP — Service Failures & Compensation: Specification

| Field | Value |
|---|---|
| Module | MOD-10 · Code `CMP` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer (report); A4 Operations (decide) |
| Status | Draft |

## 1. Purpose

When lunch is late, wrong or missing, compensate the customer, work out from recorded evidence whether the kitchen or the rider caused it, and charge the cost to whoever was at fault. Today riders and kitchens blame each other.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Incident from customer report or system detection | Collecting the evidence (MOD-06, MOD-08) |
| Evidence timeline per meal | Posting money (MOD-13) |
| Fault decision and dispute | Alert delivery (MOD-12) |
| Compensation to customer, charge to party at fault | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-50, D-06 | Late, wrong or missing food: customer is compensated `[03:36]` |
| FR-51, BR-07 | Cost borne by whoever caused the failure (cook, rider or other) `[03:36]` |
| FR-52 | Record enough evidence to decide fault; "kitchen gave late" vs "rider came late" `[03:49]`, `[03:53]` |
| FR-15 | A meal not received is not charged |
| FR-82 | Compensation is a money flow finance tracks |

## 4. Incident Types

| Type | Meaning | Detail |
|---|---|---|
| `LATE` | Delivered after the delivery window | Minutes that count as "late": **Q-24**; window: **Q-20** |
| `WRONG` | Wrong dish, diet violation, spilled | Exact list: **Q-24** |
| `MISSING` | Not delivered (`FAILED`) | |

A diet violation (for example, peanut given to a peanut-allergic subscriber) is a `WRONG` incident and must be flagged as high severity to ops straight away (derived from FR-05; may be a health risk).

## 5. Workflows

### CMP-WF-01 Open an incident
An incident opens in one of two ways:
1. **System:** a meal is `FAILED` (MOD-08), or `DELIVERED` after the window (**Q-20**, **Q-24**). The system opens it without waiting for the customer (supports FR-70).
2. **Customer:** the subscriber reports late, wrong or missing in the Customer app, with an optional photo. How long after delivery a report is accepted is **Q-49**.

One meal has at most one open incident.

### CMP-WF-02 Build the evidence timeline
For the meal the system shows, in order:

| Evidence | Source |
|---|---|
| Cut-off and lock time | MOD-05, MOD-06 |
| Cook marked ready | ORD-WF-05 (`readyAt`) |
| Rider arrived / waiting at kitchen | DLV-WF-02 |
| Rider picked up | DLV-WF-02 (`pickedUpAt`) |
| Delivered / failed, with proof | DLV-WF-03, DLV-WF-04 |
| Phone time and server time for each rider action | MOD-08 |
| Customer's report and photo | CMP-WF-01 |

### CMP-WF-03 Decide fault
1. Fault is one of `COOK`, `RIDER`, `OTHER` (for example, platform, customer not present, cook unavailable with no backup).
2. Whether the system suggests fault from the timestamps, ops decides, or both is **TBD Q-25 (P1)**. Until decided, ops decides, and the system shows the timeline (CMP-WF-02).
3. The decision, who made it, and why are recorded.

### CMP-WF-04 Compensate the customer
1. A `LATE`, `WRONG` or `MISSING` incident gives the customer compensation (D-06).
2. The amount or form (refund of that meal, credit, more) for each type is **TBD Q-24 (P1)**. The values must be settings.
3. `MISSING` meals are already not billable (FR-15). Any compensation beyond that is per Q-24.
4. MOD-13 posts the compensation.

### CMP-WF-05 Charge the party at fault
1. `COOK` at fault: the cost is deducted from that cook's next weekly payout (MOD-13).
2. `RIDER` at fault: how a rider bears cost is **Q-48** (rider pay was not discussed, Section 8).
3. `OTHER`: Dabba bears the cost.

### CMP-WF-06 Dispute
Whether and how a cook or rider can dispute a fault decision is **Q-25**. If disputes are allowed, the deduction is held until the dispute is closed (links to payout hold, **Q-17**).

## 6. Data

### Incident
| Field | Notes |
|---|---|
| incidentId | |
| mealId | |
| type | `LATE` \| `WRONG` \| `MISSING` |
| subType | For `WRONG`: dish, diet violation, spilled (**Q-24**) |
| openedBy | `SYSTEM` \| subscriberId |
| openedAt | |
| evidence | Links to timeline items and photos |
| fault | `COOK` \| `RIDER` \| `OTHER` \| empty until decided |
| decidedBy, decidedAt, decisionNote | |
| compensation | Amount / form (**Q-24**) |
| status | `OPEN` \| `DECIDED` \| `DISPUTED` \| `CLOSED` |

## 7. Business Rules

| ID | Rule | Ref |
|---|---|---|
| CMP-RL-01 | Every late, wrong or missing lunch leads to compensation for the customer. | FR-50, D-06 |
| CMP-RL-02 | The party at fault bears the cost. | FR-51, BR-07 |
| CMP-RL-03 | Every fault decision shows the timeline it was based on and who decided. | FR-52 |
| CMP-RL-04 | Missing meals are never billed. | FR-15 |
| CMP-RL-05 | All compensation and deductions go through MOD-13. | FR-82 |

## 8. Edge Cases

| ID | Case | Handling |
|---|---|---|
| CMP-EC-01 | Cook marked ready late and the rider also arrived late | Fault split or single party: **Q-25** |
| CMP-EC-02 | Rider's delivery is still unsynced when the customer reports missing | Incident stays open; decision waits for sync or ops judgment |
| CMP-EC-03 | Meal `UNFULFILLED` (no backup) | Not billed; customer treatment per Q-19b, handled in MOD-07 |
| CMP-EC-04 | Customer reports a problem days later | **Q-49** |
| CMP-EC-05 | Backup cook caused the failure | Fault is on the backup cook (current `cookId`) |

## 9. Acceptance Criteria

| ID | Criterion |
|---|---|
| CMP-AC-01 | A failed delivery opens a `MISSING` incident without any customer action. |
| CMP-AC-02 | A subscriber can report a late or wrong lunch with a photo. |
| CMP-AC-03 | Ops sees the full timeline (ready, rider arrived, pickup, delivery) for the incident's meal. |
| CMP-AC-04 | Deciding fault records who decided, when and why. |
| CMP-AC-05 | Compensation for the customer appears in the finance ledger; a cook-fault cost appears as a deduction on that cook's next payout. |
| CMP-AC-06 | A diet-violation report is flagged as high severity to ops. |

## 10. Open Questions

| ID | Question |
|---|---|
| Q-17 | Payout hold for disputes |
| Q-20 | Delivery window |
| **Q-24** (P1) | Define late and wrong; compensation per type |
| **Q-25** (P1) | How fault is decided; disputes |
| **Q-48** (new) | How does a rider bear compensation cost (pay deduction, other)? |
| **Q-49** (new) | How long after delivery can a customer report a problem? |

## 11. Dependencies

Depends on MOD-06 (meal timestamps), MOD-08 (rider evidence), MOD-13 (money). Used by MOD-12 (alerts).

## 12. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| CMP-SEC-01 | A subscriber can report problems only on their own meals. | SEC-B02 |
| CMP-SEC-02 | Uploaded photos are checked for file type and size and stored privately. They are visible only to ops and the people involved. | SEC-B03, SEC-B09 |
| CMP-SEC-03 | Evidence (timestamps, photos, reports) cannot be edited once recorded, so it can be trusted in disputes. | SEC-B07 |
| CMP-SEC-04 | Fault decisions and compensation are written to the audit log. Whether large compensation needs a second person's approval is **Q-55**. | SEC-B07, Q-55 |
| CMP-SEC-05 | A cook or rider sees evidence only for incidents about their own meals. | SEC-B02 |

## 13. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| Section 4 | Treat a diet violation as high severity (possible health risk) |
| CMP-WF-01 | System opens incidents for failed and late meals without waiting for the customer |
| CMP-WF-01 | At most one open incident per meal |
| CMP-WF-03 step 2 | Ops decides fault until Q-25 is answered |
| CMP-WF-05 step 1 | Cook's share of the cost is taken from their next weekly payout |
