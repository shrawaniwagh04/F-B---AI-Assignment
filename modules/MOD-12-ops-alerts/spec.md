# MOD-12 OPS — Ops Alerts & Console: Specification

| Field | Value |
|---|---|
| Module | MOD-12 · Code `OPS` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A4 Operations |
| Status | Draft |

## 1. Purpose

Let Rahul's ops team (3 people) find out about problems before the customer calls, instead of through WhatsApp groups. Give them one console to see the day and act.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Raising alerts from events in other modules | Detecting the events (owning modules) |
| Alert list: acknowledge, assign, resolve | Notification channel to ops (Section 8: not discussed) |
| Today's overview of meals, cooks, riders, incidents, boxes | Finance reports (MOD-13) |
| Links to act (manual backup, fault decision) | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-70 | Ops learns about problems before the customer calls; proactive alerts instead of WhatsApp groups `[04:08]` |
| Section 6 | Ops team of 3 people |
| NFR-03 | Morning-critical timing |
| Section 9 | Success signal: ops hears about problems before customers do |

## 4. Alert Sources

Which events must alert ops is **TBD Q-28**. The examples in Q-28, and where each comes from:

| Candidate alert | Source module | Event |
|---|---|---|
| Cook drop-out | MOD-07 | Unavailability reported |
| No backup found | MOD-07 | Meal `UNFULFILLED` |
| Rider not checked in | MOD-08 | Rider has not started their run by a set time |
| Delivery late | MOD-08 | Meal not delivered when the window ends (Q-20) |
| Riders with unsynced actions | MOD-08 | Actions stuck in `SAVED_ON_PHONE` / `SYNC_FAILED` too long |
| Box not returned | MOD-09 | Box overdue |
| Incident opened / diet violation | MOD-10 | New incident; diet violation is high severity |
| Payment failed | MOD-13 | Payment failure |
| Cook menu not published | MOD-02 | Next week's menu missing by deadline (Q-14) |

The list, thresholds and severity of each alert must be settings, so Q-28 can be answered without code changes.

## 5. Workflows

### OPS-WF-01 Raise an alert
1. A source module emits an event.
2. If an alert rule for that event is on, the system creates an `Alert` with severity and a link to the record (meal, cook, rider, incident).
3. Duplicate alerts for the same record and type are merged while one is open.
4. The alert appears in the Ops app at once. Sending it to phones (push, SMS, WhatsApp) is not discussed (Section 8).

### OPS-WF-02 Handle an alert
1. An ops user acknowledges the alert (`ACKNOWLEDGED`), which shows the others it is being handled.
2. The alert can be assigned to one of the ops team.
3. The ops user acts through a link: for example, assign a meal by hand within capacity (BKP-WF-03), decide fault (CMP-WF-03), contact a rider.
4. The ops user resolves it with a note (`RESOLVED`).

### OPS-WF-03 Today's overview
One screen for the working day:
- Meals by status (scheduled, locked, ready, out for delivery, delivered, failed, unfulfilled).
- Cooks unavailable today and where their meals went.
- Riders: run started, deliveries done, actions waiting to sync.
- Open incidents.
- Boxes overdue.

## 6. Data

### Alert
| Field | Notes |
|---|---|
| alertId | |
| type | From the Section 4 list (Q-28) |
| severity | `HIGH` \| `MEDIUM` \| `LOW` |
| refType, refId | Meal, cook, rider, incident, box, payment |
| raisedAt | |
| status | `OPEN` \| `ACKNOWLEDGED` \| `RESOLVED` |
| assignedTo, resolvedBy, resolutionNote | |

### AlertRule
| Field | Notes |
|---|---|
| type | |
| enabled | |
| threshold | For time-based alerts (for example, minutes late) |
| severity | |

## 7. Business Rules

| ID | Rule | Ref |
|---|---|---|
| OPS-RL-01 | Alerts are raised from system events, not from customer calls. | FR-70 |
| OPS-RL-02 | Alert types, thresholds and severity are settings. | Q-28 |
| OPS-RL-03 | Ops manual actions follow the same rules as the system (for example, never above cook capacity). | BR-03 |

## 8. Edge Cases

| ID | Case | Handling |
|---|---|---|
| OPS-EC-01 | Many meals fail together (for example, one rider's phone dies) | Merge into one alert per rider, not one per meal |
| OPS-EC-02 | Two ops users act on the same alert | Acknowledge shows who has it; second user is warned |
| OPS-EC-03 | Alert condition clears by itself (rider syncs) | Alert closes automatically with a note |

## 9. Acceptance Criteria

| ID | Criterion |
|---|---|
| OPS-AC-01 | When a meal becomes `UNFULFILLED`, an alert appears in the Ops app without a customer call. |
| OPS-AC-02 | An ops user can acknowledge, assign and resolve an alert with a note. |
| OPS-AC-03 | Turning an alert rule off in settings stops new alerts of that type. |
| OPS-AC-04 | The overview shows meal counts by status for today. |
| OPS-AC-05 | A manual meal assignment from an alert is refused if the cook is at capacity. |

## 10. Open Questions

| ID | Question |
|---|---|
| Q-14 | Menu publishing deadline (for the "menu missing" alert) |
| Q-20 | Delivery window (for "late") |
| **Q-28** | Which problems alert ops |
| Section 8 | Notification channel to ops |

## 11. Dependencies

Depends on MOD-02, MOD-06, MOD-07, MOD-08, MOD-09, MOD-10, MOD-13 (event sources).

## 12. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6. Ops users can see a lot of personal data and act on money, so their actions need a record.

| ID | Control | Ref |
|---|---|---|
| OPS-SEC-01 | Only `OPS` users (and finance, per Q-30) can open the Ops app. | SEC-B02 |
| OPS-SEC-02 | Every ops action (acknowledge, assign, resolve, manual meal assignment, fault decision) is written to the audit log. | SEC-B07 |
| OPS-SEC-03 | Opening a subscriber's contact details is logged. | SEC-B03, SEC-B07 |
| OPS-SEC-04 | If alerts are later sent outside the app (channel not discussed), they carry no personal data, only a link into the Ops app. | SEC-B03 |

## 13. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| Section 4 | Extra candidate alerts beyond the Q-28 examples: riders with unsynced actions, incident opened, menu not published |
| OPS-WF-01 step 3 | Merge duplicate alerts for the same record |
| OPS-WF-02 | Acknowledge / assign / resolve flow |
| OPS-EC-01 | Merge many failures from one rider into one alert |
| OPS-EC-03 | Close an alert automatically when its condition clears |
