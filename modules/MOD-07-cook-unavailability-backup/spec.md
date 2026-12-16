# MOD-07 BKP — Cook Unavailability & Backup: Specification

| Field | Value |
|---|---|
| Module | MOD-07 · Code `BKP` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A2 Cook (report); System (reassign); A4 Operations (view, alerts) |
| Status | Draft |

## 1. Purpose

When a cook cannot cook (sick, gas cylinder empty, festival), move their lunches to other cooks automatically instead of ops phoning around. Never overload the backup cook, respect each subscriber's dietary needs, and handle the case where nobody has room.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Cook reports a day off | Capacity check itself (MOD-06) |
| Automatic backup reassignment | Money for backup meals (MOD-13; C-3) |
| Meals with no backup (`UNFULFILLED`) | Alert delivery (MOD-12) |
| Undoing a reported day off | Consequences for frequent drop-outs (Q-18) |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-25 | Cook reports they cannot cook on a day `[02:14]` |
| FR-30 | System arranges meals from other cooks automatically; today done by phone `[02:14]`, `[02:27]` |
| FR-31, D-05 | Backup never exceeds the backup cook's capacity; capacity wins over the lunch guarantee |
| FR-32 | Backup respects the subscriber's dietary needs |
| BR-01 | Lunch every working day, except when no cook has spare capacity |
| FR-15 | A meal not received is not charged |
| FR-70 | Ops should know before the customer calls |
| C-3 | Backup cook's price differs from the original cook's |

## 4. Workflows

### BKP-WF-01 Cook reports unavailability
1. In the Cook app, the cook picks one or more dates and a reason (sick, gas empty, festival, other).
2. Minimum notice is **TBD Q-18**. The app accepts reports for today as well, because a cook may fall sick in the morning.
3. The system records an `Unavailability` and starts BKP-WF-02 straight away for each affected date.

### BKP-WF-02 Automatic backup
For each affected meal on that date (statuses `SCHEDULED` or `LOCKED`):
1. Build the candidate list from MOD-06's ranking: active cooks, not unavailable that day.
2. Keep only cooks that can meet the meal's dietary needs (FR-32, **Q-05**).
3. Keep only cooks with spare capacity that day (FR-31, ORD-RL-01).
4. Further ordering (distance, rating, menu similarity) is **TBD Q-19a**.
5. Assign the meal to the first candidate in one atomic step with the capacity check. Set `cookId` to the backup cook and keep `originalCookId`.
6. If no candidate is left, mark the meal `UNFULFILLED` (BKP-WF-03).

### BKP-WF-03 No backup available
1. The meal becomes `UNFULFILLED` and **not billable** (FR-15, D-05).
2. An alert is raised to ops (MOD-12). "No backup found" is one of the example alerts in Q-28.
3. What the customer gets beyond not being charged (credit, extra compensation, ops arranging food by hand) is **TBD Q-19b (P1)**.
4. If ops finds food by hand, they can assign the meal to a cook, but **still only within capacity** (ORD-RL-01).

### BKP-WF-04 Subscriber is told
The subscriber sees in the Customer app that their lunch that day comes from a different cook, or that no lunch is available. The channel (push, SMS, WhatsApp) was not discussed (Section 8). Whether the subscriber can refuse a backup cook is **Q-45**.

### BKP-WF-05 Cook withdraws the report
The call did not cover a cook who reports a day off and then finds they can cook after all. **Q-61.** Until it is answered, a reassignment, once made, stands.

## 5. Data

### Unavailability
| Field | Notes |
|---|---|
| unavailabilityId | |
| cookId | |
| date | One record per date |
| reason | `SICK` \| `GAS_EMPTY` \| `FESTIVAL` \| `OTHER` |
| reportedAt | For notice rules (Q-18) |
| status | `ACTIVE` \| `WITHDRAWN` |

### BackupAssignment
| Field | Notes |
|---|---|
| mealId | |
| originalCookId, backupCookId | backupCookId empty if `UNFULFILLED` |
| decidedAt | |
| method | `AUTO` \| `OPS_MANUAL` |
| reasonNotAssigned | For example, "no capacity", "no diet match" |

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| BKP-RL-01 | Backup never exceeds the backup cook's capacity. | FR-31, BR-03 |
| BKP-RL-02 | Backup never sends a meal to a cook who cannot meet the subscriber's dietary needs. | FR-32 |
| BKP-RL-03 | If no cook qualifies, the meal is `UNFULFILLED`, not billed, and ops is alerted. | D-05, FR-15, FR-70 |
| BKP-RL-04 | Reassignment runs without ops action. | FR-30 |
| BKP-RL-05 | Which cook is paid, and at which price, follows Q-19a / C-3. Until decided, the subscriber is not charged more than their own subscription price. | C-3 |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| BKP-EC-01 | Cook reports after the cut-off on the day | Still reassigned if any cook has capacity; else `UNFULFILLED` |
| BKP-EC-02 | Two cooks drop out at once and compete for the same backup slots | Atomic capacity check; meals that miss become `UNFULFILLED` |
| BKP-EC-03 | Subscriber is Jain and only non-Jain cooks have room | `UNFULFILLED` (BKP-RL-02) |
| BKP-EC-04 | Cook reports a whole week off | One unavailability per date; each date runs separately |
| BKP-EC-05 | Backup cook is far from the subscriber | Distance rule **Q-19a**; delivery routing **Q-20** |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| BKP-AC-01 | When a cook reports a day off, all their meals that day are reassigned or marked `UNFULFILLED`, with no ops action. |
| BKP-AC-02 | No backup cook ends up above capacity, even when several cooks drop out together. |
| BKP-AC-03 | A meal with a peanut allergy or Jain need is never given to a cook who cannot meet it. |
| BKP-AC-04 | An `UNFULFILLED` meal is not billed and raises an ops alert. |
| BKP-AC-05 | The subscriber sees in the app that a different cook will make the lunch, or that none is available. |
| BKP-AC-06 | Each reassigned meal keeps the original cook's id for payouts and reports. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-05 | Dietary needs: how cooks declare what they can meet |
| Q-18 | Notice period; consequences for drop-outs |
| **Q-19a** (P1) | How backup cooks are chosen; who is paid, at whose price |
| **Q-19b** (P1) | What the customer gets when there is no backup |
| Q-28 | Which events alert ops |
| **Q-45** (new) | Is the subscriber asked before a backup cook is used, and can they refuse (and skip without charge)? |
| **Q-61** (new) | If a cook withdraws a day-off report, do their meals come back from the backup cook? |

## 10. Dependencies

Depends on MOD-02 (cook availability, capacity), MOD-06 (meals, ranking, capacity check). Used by MOD-12 (alerts), MOD-13 (settlement).

## 11. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| BKP-SEC-01 | A cook can report unavailability only for themselves. Whether ops may report on a cook's behalf is **Q-37**. Each report records who made it. | SEC-B02, SEC-B07 |
| BKP-SEC-02 | A backup cook gets only what the original cook would get for the meal (dish and dietary notes), nothing more. | SEC-B03 |
| BKP-SEC-03 | Every manual assignment by ops is written to the audit log and still passes the capacity check. | SEC-B07, BR-03 |

## 12. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| BKP-WF-01 step 2 | Accept same-day reports (a cook may fall sick in the morning) |
| BKP-WF-01 step 1 | Reason list: sick, gas empty, festival, other (the three examples from `[02:14]` plus "other") |
| BKP-WF-03 step 1 | An `UNFULFILLED` meal is not billed (follows from FR-15) |
| BKP-RL-05 | Subscriber not charged more than their own price for a backup meal (until Q-19a) |
