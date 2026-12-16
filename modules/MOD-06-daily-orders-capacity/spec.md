# MOD-06 ORD — Daily Orders & Capacity Allocation: Specification

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | System; A2 Cook (read); A4 Operations (read) |
| Status | Draft |

## 1. Purpose

Turn subscriptions into a concrete list of lunches for each working day, per cook, and **never** give a cook more meals than they declared. Rank cooks so that higher-rated cooks get more orders while new cooks still get a fair chance.

This module owns the **Meal** record: one lunch, for one person, on one day. Other modules change its status.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Creating daily meals from subscriptions and trials | Skip / pause rules (MOD-05) |
| Capacity check on every assignment | Backup reassignment logic (MOD-07) |
| Locking the day's list for the cook | Delivery (MOD-08) |
| Cook's daily list and handover to rider | Ratings collection (MOD-11) |
| Ranking cooks for allocation | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-22, BR-03 | Never assign more meals than declared capacity. Hard rule; two cooks lost in the pilot `[01:51]` |
| D-05 | Capacity wins over the lunch guarantee |
| FR-61 | Higher-rated cooks get more orders `[03:53]` |
| FR-62, BR-08 | New cooks still get a fair chance `[03:53]` |
| FR-21 | Declared capacity (MOD-02) |
| FR-13 | Cook needs a final list before shopping (cut-off) |
| NFR-03 | Morning timing must be reliable |

## 4. Meal Status

| Status | Meaning | Set by |
|---|---|---|
| `SCHEDULED` | Expected lunch, changeable | ORD |
| `SKIPPED` | Skipped before cut-off | CHG |
| `PAUSED` | Paused before cut-off | CHG |
| `LOCKED` | Cut-off passed; on the cook's final list | ORD |
| `CANCELLED_LATE` | Cancelled after cut-off; billable | CHG |
| `READY` | Cook handed it to the rider (time recorded) | ORD / DLV |
| `OUT_FOR_DELIVERY` | Rider picked up | DLV |
| `DELIVERED` | Delivered (to person or reception) | DLV |
| `FAILED` | Not delivered | DLV / CMP |
| `UNFULFILLED` | No cook had capacity (D-05) | BKP |

```
SCHEDULED ──► SKIPPED / PAUSED                (before cut-off)
SCHEDULED ──► LOCKED ──► READY ──► OUT_FOR_DELIVERY ──► DELIVERED
                │                                  └──► FAILED
                ├──► CANCELLED_LATE                (after cut-off)
                └──► UNFULFILLED                   (cook dropped out, no backup)
```

## 5. Workflows

### ORD-WF-01 Create meals
1. When a subscription or trial becomes active, the system creates one `Meal` per person per working day (**Q-34**) in the period.
2. Each meal copies: subscriber, cook, delivery address, dietary needs (FR-05), and price snapshot.
3. Each creation passes the capacity check (ORD-RL-01).

### ORD-WF-02 Capacity check
1. For a cook and a day, **committed** = count of meals in `SCHEDULED`, `LOCKED`, `READY`, `OUT_FOR_DELIVERY`, `DELIVERED`, and `CANCELLED_LATE` (still cooked: **Q-12a**).
2. A new assignment is allowed only if committed + 1 ≤ capacity (per day or per week: **Q-15**).
3. The check and the assignment are one atomic step, so two requests cannot both take the last slot.
4. The same check is used by MOD-03 (subscribe), MOD-04 (trial), MOD-05 (resume) and MOD-07 (backup).

### ORD-WF-03 Lock the day's list
1. At each meal's cut-off (MOD-05, **Q-11a**), all its `SCHEDULED` meals become `LOCKED`.
2. The cook sees the final count and the dietary notes for that day so they can shop (when the list is shown to the cook relative to their shopping time is **Q-44**).

### ORD-WF-04 Cook's daily list
The cook app shows, for a day: number of lunches, the dish from the menu, and each meal's dietary needs (for example, "no peanut", "Jain"). It does not need subscriber phone numbers.

### ORD-WF-05 Handover to rider
The cook (or rider, see MOD-08) marks meals `READY` at handover. The time is recorded as evidence for fault decisions (FR-52, MOD-10).

### ORD-WF-06 Rank cooks for allocation
1. Gives MOD-03 (search order) and MOD-07 (backup choice) a ranked list of cooks with spare capacity.
2. Rating raises rank (FR-61). New cooks get a boost so they still receive orders (FR-62).
3. The balance (boost length, weights) and when allocation applies (only search order, or also backup) are **TBD Q-27**. The weights must be settings, not code.

## 6. Data

### Meal
| Field | Notes |
|---|---|
| mealId | |
| date | Working day |
| subscriptionId / trialId | |
| subscriberId | |
| cookId | Current cook |
| originalCookId | Set if a backup cook took over (MOD-07) |
| deliveryAddress | Default or one-day override (MOD-05) |
| dietarySnapshot | Copied from DietaryProfile |
| priceSnapshot | Used by MOD-13 |
| status | See Section 4 |
| readyAt, pickedUpAt, deliveredAt | Timestamps for evidence (FR-52) |
| billable | Set from MOD-05 rules |

## 7. Business Rules

| ID | Rule | Ref |
|---|---|---|
| ORD-RL-01 | No assignment of any kind may take a cook above capacity. No ops override. | FR-22, BR-03 |
| ORD-RL-02 | When capacity and the lunch guarantee conflict, capacity wins. | D-05 |
| ORD-RL-03 | After lock, a cook's list does not grow except by backup (MOD-07), which also passes ORD-RL-01. | FR-13, FR-31 |
| ORD-RL-04 | Ranking must give new cooks orders as well as top-rated cooks. | FR-61, FR-62 |

## 8. Edge Cases

| ID | Case | Handling |
|---|---|---|
| ORD-EC-01 | Two subscribers race for the last slot | Atomic check; one wins (ORD-WF-02 step 3) |
| ORD-EC-02 | Ops tries to add a meal to a full cook | Refused (ORD-RL-01) |
| ORD-EC-03 | Cook capacity is per week and a subscription spans weeks | Check per week (**Q-15**) |
| ORD-EC-04 | Public holiday in the month | Not a working day if Q-34 says so; no meal created |
| ORD-EC-05 | New cook with no ratings | Still ranked through the new-cook boost (FR-62) |

## 9. Acceptance Criteria

| ID | Criterion |
|---|---|
| ORD-AC-01 | Activating a subscription creates one meal per working day in its period. |
| ORD-AC-02 | A cook with capacity N never has more than N committed meals on a day, across subscribe, trial, resume and backup. |
| ORD-AC-03 | Ten parallel requests for a cook's last slot create exactly one meal. |
| ORD-AC-04 | At cut-off, scheduled meals become locked and the cook sees the final count with dietary notes. |
| ORD-AC-05 | Marking a meal ready records the handover time. |
| ORD-AC-06 | With equal capacity, a higher-rated cook ranks above a lower-rated one, and a new cook with no rating still appears in the ranked list. |

## 10. Open Questions

| ID | Question |
|---|---|
| Q-11a | Cut-off reference time (drives lock time) |
| Q-12a | Is a late-cancelled meal still cooked (counts as committed)? |
| Q-15 | Capacity per day or per week |
| Q-27 | Balancing rating vs new cooks; where allocation applies |
| Q-34 | Working days |
| **Q-44** (new) | When does the cook see the final list: at cut-off, or earlier as a forecast? Does it come before their market trip? |

## 11. Dependencies

Depends on MOD-02 (capacity), MOD-03 (subscriptions), MOD-05 (changes), MOD-11 (ratings). Used by MOD-07, MOD-08, MOD-10, MOD-12, MOD-13.

## 12. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| ORD-SEC-01 | A cook sees only their own meals: count, dish and dietary notes. Whether cooks see subscriber names, phones or addresses is **Q-57**. Until decided, they do not. | SEC-B02, SEC-B03, Q-57 |
| ORD-SEC-02 | The capacity check runs on the server inside the same transaction as the assignment. No API, including ops tools, can skip it. | BR-03 |
| ORD-SEC-03 | Changes to ranking settings are written to the audit log, because ranking affects cooks' income. | SEC-B07 |

## 13. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| Section 4 | The meal status list and lifecycle |
| ORD-WF-02 step 1 | Which statuses count as "committed" against capacity |
| ORD-WF-05 | Record the handover time when the cook marks a meal ready |
| ORD-WF-06 step 3 | Ranking weights kept as settings |
| ORD-AC-06 | Expected ranking behaviour (exact rule is Q-27) |
