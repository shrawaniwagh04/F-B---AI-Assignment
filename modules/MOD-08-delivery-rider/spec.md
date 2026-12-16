# MOD-08 DLV — Delivery & Rider: Specification

| Field | Value |
|---|---|
| Module | MOD-08 · Code `DLV` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A3 Rider; A4 Operations (view) |
| Status | Draft |

## 1. Purpose

Let riders pick up lunches from several kitchens and deliver them before lunch, including at offices where riders cannot pass reception. The rider app must work without network and always show clearly whether each delivery has been recorded.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Rider's pickup and drop list for the day | Rider pay and employment (Section 8) |
| Pickup at kitchen (handover time) | Route optimisation (Q-20) |
| Delivery to person or reception | Steel box counts (MOD-09, uses the same offline queue) |
| Failed delivery | Fault decision (MOD-10) |
| Offline recording and sync status | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-40 | Pick up from multiple kitchens and deliver before lunch `[02:44]` |
| FR-42 | Offices where riders are not allowed past reception `[02:44]` |
| FR-43, NFR-01 | Works without network (for example, IT park basement); rider marks delivery offline and clearly sees whether it was recorded; today the app hangs `[02:44]`, `[03:12]` |
| FR-52 | Timestamps at pickup and delivery are evidence for fault decisions |
| NFR-03 | Dispatch must be reliable before lunch |

## 4. Workflows

### DLV-WF-01 Get the day's run
1. Each rider is given a list of pickups (kitchens) and drops (addresses) for the day. How riders are assigned (ops by hand or automatic) is **TBD Q-20**.
2. The app downloads the whole list, with addresses and drop instructions, while it has network, so the run works offline afterwards.
3. The delivery deadline ("before lunch" = by what time) is **TBD Q-20**.

### DLV-WF-02 Pickup at kitchen
1. At each kitchen the rider marks the meals picked up.
2. The app records the pickup time on the phone straight away. Meals become `OUT_FOR_DELIVERY` (MOD-06).
3. If the food is not ready when the rider arrives, the rider can mark "waiting at kitchen", with the time. This is evidence for MOD-10 ("kitchen gave late" vs "rider came late", `[03:49]`).

### DLV-WF-03 Deliver
1. At the address the rider marks the meal delivered: to the person, or to reception (FR-42).
2. The proof captured (photo, receptionist name, OTP) is **TBD Q-22 / Q-23**.
3. For a reception drop, the subscriber is told the lunch is at reception (channel not discussed, Section 8).
4. The meal becomes `DELIVERED` with the delivery time.

### DLV-WF-04 Failed delivery
1. The rider marks the meal not delivered, with a reason (address closed, reception refused, subscriber unreachable, other).
2. The meal becomes `FAILED`. It is not billable (FR-15), and MOD-10 opens an incident.

### DLV-WF-05 Offline recording and sync
1. Every rider action (pickup, waiting, delivered, failed, box collected) is saved **on the phone first**, then sent to the server.
2. The app never blocks the rider while waiting for the network. The screen returns at once.
3. Each delivery shows one of three states, always visible:

| State | Shown to rider |
|---|---|
| `SAVED_ON_PHONE` | "Saved on phone, not yet sent" |
| `SYNCED` | "Recorded" (server confirmed) |
| `SYNC_FAILED` | "Not recorded, tap to retry" with the reason |

4. When the network returns, the app sends the saved actions in order, without the rider doing anything.
5. Every action carries a unique id, so sending it twice records it once.
6. Each action keeps two times: when it happened on the phone, and when the server received it. Fault decisions use the phone time (FR-52); how far phone time can be trusted is part of **Q-25**.
7. How long a rider may stay offline is **Q-23**. Ops sees riders with actions waiting to sync (MOD-12).
8. What happens when ops changes a meal (for example, address) while the rider is offline is **Q-46**.

## 5. Data

### DeliveryRun
| Field | Notes |
|---|---|
| runId, riderId, date | |
| stops[] | Ordered pickups and drops (assignment **Q-20**) |

### RiderAction
| Field | Notes |
|---|---|
| actionId | Unique, created on the phone |
| mealId | |
| type | `PICKUP` \| `WAITING_AT_KITCHEN` \| `DELIVERED` \| `DELIVERED_RECEPTION` \| `FAILED` |
| deviceTime | When it happened |
| serverTime | When received |
| proof | Photo / name / OTP (**Q-22, Q-23**) |
| failReason | For `FAILED` |
| syncState | `SAVED_ON_PHONE` \| `SYNCED` \| `SYNC_FAILED` (phone side) |

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| DLV-RL-01 | The rider app never hangs waiting for the network; every action saves locally first. | FR-43, NFR-01 |
| DLV-RL-02 | Each delivery always shows its sync state in plain words. | FR-43 |
| DLV-RL-03 | Unsynced actions are never deleted, including on logout or app restart. | FR-43 |
| DLV-RL-04 | Sending the same action twice records it once. | NFR-02 (derived) |
| DLV-RL-05 | Pickup and delivery times are always recorded, for fault decisions. | FR-52 |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| DLV-EC-01 | Rider marks delivered in a basement with no signal | Saved on phone; shown as "Saved on phone"; synced later |
| DLV-EC-02 | App is killed before sync | Actions survive the restart and sync later (DLV-RL-03) |
| DLV-EC-03 | Phone sends an action, the reply is lost, the phone retries | Recorded once (DLV-RL-04) |
| DLV-EC-04 | Server refuses an action (for example, meal was reassigned) | Shown as "Not recorded" with the reason; ops alerted (**Q-46**) |
| DLV-EC-05 | Reception refuses to accept food | `FAILED` with reason; MOD-10 incident |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| DLV-AC-01 | With network off, the rider can mark a delivery; the screen responds at once and shows "Saved on phone". |
| DLV-AC-02 | When network returns, the delivery syncs without rider action and shows "Recorded". |
| DLV-AC-03 | Closing and reopening the app offline keeps all unsynced actions. |
| DLV-AC-04 | A duplicate send of the same action creates one record. |
| DLV-AC-05 | A rider can mark a reception drop-off, and the subscriber can see that their lunch is at reception. |
| DLV-AC-06 | Pickup and delivery times are stored for every delivered meal. |
| DLV-AC-07 | A failed delivery makes the meal not billable and opens an incident. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-20 | Delivery window; how riders are assigned; rider employment model |
| Q-22 | What counts as delivered at reception; how the subscriber is told |
| Q-23 | Offline proof; maximum offline time |
| Q-25 | Trust in phone timestamps for fault |
| **Q-46** (new) | If ops or the system changes a meal while the rider is offline, which version wins when the rider syncs? |

## 10. Dependencies

Depends on MOD-06 (meals, statuses). Used by MOD-09 (boxes), MOD-10 (evidence), MOD-12 (alerts).

## 11. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6. The rider phone holds personal data offline, so it needs extra care.

| ID | Control | Ref |
|---|---|---|
| DLV-SEC-01 | A rider can download and see only their own run for today. | SEC-B02 |
| DLV-SEC-02 | Names, addresses and drop notes stored on the phone are kept in the app's private storage, encrypted, and removed once the run is finished and synced. | SEC-B03, SEC-B04 |
| DLV-SEC-03 | The server accepts a rider action only for a meal on that rider's run, and only once (unique action id). | SEC-B02, SEC-B11 |
| DLV-SEC-04 | Phone times are recorded as given but checked on sync. Impossible values (in the future, or delivery before pickup) are flagged, because they feed fault decisions. | SEC-B10, FR-52 |
| DLV-SEC-05 | Proof photos are visible only to ops and the subscriber concerned. How long they are kept is **Q-53**. | SEC-B03, Q-53 |
| DLV-SEC-06 | If a phone is lost, its sessions can be ended remotely. What happens to its unsynced actions is **Q-59**. | Q-59 |
| DLV-SEC-07 | Any delivery OTP (if chosen in Q-22 / Q-23) is single-use and tied to one meal. | SEC-B05 |

## 12. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| DLV-WF-01 step 2 | Download the whole run while online so it works offline |
| DLV-WF-02 step 3 | "Waiting at kitchen" action, to help settle kitchen-vs-rider blame (supports FR-52) |
| DLV-WF-04 step 1 | Failure reason list |
| DLV-WF-05 step 3 | The three sync states and their wording |
| DLV-WF-05 step 6 | Use phone time for fault decisions (final rule is Q-25) |
