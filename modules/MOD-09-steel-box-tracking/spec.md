# MOD-09 BOX — Steel Box Tracking: Specification

| Field | Value |
|---|---|
| Module | MOD-09 · Code `BOX` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A3 Rider (record); A4 Operations (view) |
| Status | Draft |

## 1. Purpose

Track the reusable steel boxes lunches travel in, so everyone can see where boxes are and which are not coming back. Many boxes are being lost today.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Box going out with a meal | Charging customers for lost boxes (Q-21) |
| Empty box collected back | Buying new boxes |
| Box returned to kitchen | |
| Outstanding and lost box report | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-41 | Meals travel in reusable steel boxes that must come back; the system must track boxes because many are lost `[02:44]` |
| FR-43 | Rider records are made offline (box actions use the same offline queue as MOD-08) |
| Section 9 | Success signal: fewer lost steel boxes |

## 4. Tracking Level

Whether each box has its own ID (QR or barcode) is **TBD Q-21**. The module supports both:

| Mode | How it works |
|---|---|
| **Per box** (if boxes get IDs) | Rider scans the box at pickup, delivery and collection. Each box has a known holder. |
| **Per count** (no IDs) | The system counts boxes held by each subscriber, rider and kitchen. |

The rest of this spec says "box" for either.

## 5. Workflows

### BOX-WF-01 Box goes out
1. At kitchen pickup (DLV-WF-02), the boxes for those meals move from kitchen to rider.
2. At delivery (DLV-WF-03), each box moves from rider to subscriber (or to reception for that subscriber).

### BOX-WF-02 Empty box collected
1. When the rider next visits the subscriber, they collect empty boxes (when: **Q-21**, for example with the next day's delivery).
2. The rider records how many (or which) boxes were collected. Boxes move subscriber → rider.
3. Recorded offline first, like any rider action (MOD-08).

### BOX-WF-03 Box returned to kitchen
1. The rider drops empty boxes at a kitchen. Boxes move rider → kitchen.
2. Whether boxes belong to Dabba (any kitchen) or to each cook (must go back to that cook) is **Q-47**.

### BOX-WF-04 Outstanding boxes
1. Ops sees, for each subscriber, rider and kitchen, how many boxes they hold and for how long.
2. A box held by a subscriber beyond a limit becomes "overdue". The limit, and what happens after it (deposit, charge), are **Q-21**.
3. Overdue boxes can raise an ops alert ("box not returned" is an example in Q-28).

### BOX-WF-05 Mark lost
Ops marks a box (or count) as lost, with a reason. Any charge to a subscriber is **Q-21** and would be posted in MOD-13.

## 6. Data

### Box (per-box mode)
| Field | Notes |
|---|---|
| boxId | Printed code (**Q-21**) |
| owner | Dabba or cookId (**Q-47**) |
| currentHolderType, currentHolderId | `KITCHEN` \| `RIDER` \| `SUBSCRIBER` |
| status | `IN_USE` \| `OVERDUE` \| `LOST` \| `RETIRED` |

### BoxMovement
| Field | Notes |
|---|---|
| movementId | Unique, created on the phone |
| boxId or count | Depends on mode |
| fromType/fromId, toType/toId | |
| mealId | When the move is part of a delivery |
| deviceTime, serverTime | Same as MOD-08 |
| recordedBy | Rider or ops |

## 7. Business Rules

| ID | Rule | Ref |
|---|---|---|
| BOX-RL-01 | Every box that goes out with a meal has a recorded holder until it is back at a kitchen or marked lost. | FR-41 |
| BOX-RL-02 | Box actions by riders work offline and sync like deliveries. | FR-43 |
| BOX-RL-03 | Box charges, if any, go through MOD-13 so finance can reconcile them. | FR-80 |

## 8. Edge Cases

| ID | Case | Handling |
|---|---|---|
| BOX-EC-01 | Subscriber pauses with a box at home | Box stays with the subscriber and ages toward overdue (Q-21) |
| BOX-EC-02 | Reception drop: who holds the box? | Recorded against the subscriber |
| BOX-EC-03 | Rider collects more boxes than the subscriber is shown holding | Recorded; difference flagged to ops |
| BOX-EC-04 | Subscription ends with boxes outstanding | Listed for ops follow-up |

## 9. Acceptance Criteria

| ID | Criterion |
|---|---|
| BOX-AC-01 | After a delivery, the subscriber is shown holding the box(es) for that meal. |
| BOX-AC-02 | A rider can record collecting empty boxes offline, and the counts update after sync. |
| BOX-AC-03 | Ops can see how many boxes each subscriber, rider and kitchen holds, and which are overdue. |
| BOX-AC-04 | Ops can mark a box as lost, with a reason. |

## 10. Open Questions

| ID | Question |
|---|---|
| Q-21 | Box IDs; collection timing; deposit or charge for unreturned boxes |
| Q-28 | Alerts for boxes not returned |
| **Q-47** (new) | Do boxes belong to Dabba or to each cook? Must a box return to the same kitchen? |

## 11. Dependencies

Depends on MOD-08 (rider actions, offline queue). Used by MOD-12 (alerts), MOD-13 (charges, if any).

## 12. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| BOX-SEC-01 | Box movements are accepted only from an authenticated rider or ops user, and recorded against them. | SEC-B01, SEC-B07 |
| BOX-SEC-02 | If boxes have codes (Q-21), the server rejects codes it does not know. | SEC-B09 |
| BOX-SEC-03 | Marking a box lost, and any charge to a subscriber, is written to the audit log with the ops user. | SEC-B07 |

## 13. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| Section 4 | Support both per-box and per-count tracking until Q-21 is answered |
| BOX-WF-04 | "Overdue" status for boxes held too long (limit is Q-21) |
| BOX-WF-05 | Ops can mark a box lost |
| BOX-EC-02 | A box left at reception counts as held by the subscriber |
