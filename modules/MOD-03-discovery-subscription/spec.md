# MOD-03 SUB — Discovery & Subscription: Specification

| Field | Value |
|---|---|
| Module | MOD-03 · Code `SUB` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer |
| Status | Draft |

## 1. Purpose

Let a subscriber find a nearby cook, see the menu and price, record dietary needs, and buy a monthly lunch subscription paid in advance, alone or as a group.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Search for cooks near a location | Skip, pause, address change (MOD-05) |
| Cook detail: menu, price, rating | Free trial and referral (MOD-04) |
| Dietary needs | Payment collection itself (MOD-13) |
| Monthly subscription paid in advance | Daily meal list (MOD-06) |
| Group subscription | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-01 | Find cooks near the subscriber's location `[00:44]` |
| FR-02, BR-11, D-07 | Monthly plan, paid in advance, lunch only |
| FR-03 | Subscription shared by a group (flatmates, family) `[01:29]` |
| FR-04 | View the cook's weekly menu `[01:51]` |
| FR-05 | Record dietary needs: allergies (for example, peanut), Jain (no onion, no garlic) `[01:29]` |
| FR-22, BR-03 | A subscription must not push a cook above capacity (derived) |
| BR-01 | Lunch on every working day (Q-34) |

## 4. Workflows

### SUB-WF-01 Find nearby cooks
1. The subscriber gives a location (current location or a saved address).
2. The system lists `ACTIVE` cooks within the "near" rule (**Q-01**).
3. Each result shows: name, price (MOD-02), rating (MOD-11), whether the cook can take more subscribers (spare capacity from MOD-06), and whether the cook can meet the subscriber's dietary needs (**Q-05**).
4. The order of results is part of allocation (FR-61, FR-62, **Q-27**). MOD-06 provides the ranking.

### SUB-WF-02 View cook detail
Shows the cook's profile, current weekly menu (FR-04), price and rating.

### SUB-WF-03 Record dietary needs
1. The subscriber records needs: allergies and Jain at minimum (FR-05).
2. Fixed list or free text is **TBD Q-05**.
3. Dietary needs are copied onto each daily meal (MOD-06), so a backup cook (MOD-07) can see them (FR-32).

### SUB-WF-04 Subscribe and pay in advance
1. The subscriber picks a cook and a start date.
2. The system works out the working days in the period (**"month" definition: Q-41; working days: Q-34**) and the amount (**price basis: Q-02**).
3. The system checks the cook has room for one more lunch on every working day in the period (SUB-RL-02). If not, the subscription is refused. Whether a waitlist is offered is **Q-39**.
4. The subscriber pays in advance through MOD-13. The subscription is `PENDING_PAYMENT` until payment succeeds.
5. On success the status becomes `ACTIVE`, the price is frozen on the subscription (see Q-16b), and MOD-06 creates the daily meals.
6. If payment fails, the reserved capacity is released.

### SUB-WF-05 Group subscription
1. One subscriber creates a group and invites members (flatmates, family).
2. Each member has their own account (MOD-01).
3. Open points, all **Q-04**: one payer or split payment; one address or several; per-member dietary needs; per-member skips.
4. Until Q-04 is answered: one payer, one delivery address, and one lunch per member per working day, each counted against the cook's capacity.

### SUB-WF-06 View my subscription
Shows the cook, period, status, upcoming lunches and their status (from MOD-06), and money paid and credits (from MOD-13).

### SUB-WF-07 Renewal and end of month
Whether a subscription renews automatically is **Q-40**. Switching cooks or cancelling mid-month is **Q-03**.

## 5. Data

### Subscription
| Field | Notes |
|---|---|
| subscriptionId | |
| ownerId | Paying subscriber |
| groupId | Optional (FR-03) |
| cookId | |
| startDate, endDate | Month definition **Q-41** |
| defaultDeliveryAddress | |
| priceSnapshot | Price version at purchase (Q-16b) |
| amountPaid | From MOD-13 |
| status | `PENDING_PAYMENT` \| `ACTIVE` \| `PAUSED` \| `ENDED` \| `CANCELLED` |

### Group
| Field | Notes |
|---|---|
| groupId, ownerId | |
| members[] | userIds |

### DietaryProfile
| Field | Notes |
|---|---|
| userId | Per person (per group member: **Q-04**) |
| allergies[] | For example, peanut |
| jain | Boolean (no onion, no garlic) |
| other | **Q-05** |

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| SUB-RL-01 | Only lunch is sold. | BR-11, D-07 |
| SUB-RL-02 | A subscription (or a new group member) is accepted only if the cook stays within capacity on every working day it covers. | FR-22, BR-03 |
| SUB-RL-03 | Payment is taken before the subscription becomes active. | FR-02 |
| SUB-RL-04 | Dietary needs travel with every meal so any cook preparing it sees them. | FR-05, FR-32 |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| SUB-EC-01 | Two people try to take the cook's last free slot at the same moment | Only one succeeds; the other is told the cook is full (SUB-RL-02) |
| SUB-EC-02 | Cook is full on some days in the month but not others | Refused as a whole until Q-15 / Q-39 say otherwise |
| SUB-EC-03 | Subscriber's needs (for example, Jain) cannot be met by the chosen cook | Shown as a warning in search; whether to block is **Q-05** |
| SUB-EC-04 | Payment succeeds but the app closes before confirming | Status comes from the payment result in MOD-13, not from the app |
| SUB-EC-05 | Start date is mid-month | Amount covers the working days in the period (**Q-41**, Q-02) |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| SUB-AC-01 | Searching from a location lists only active cooks inside the "near" rule. |
| SUB-AC-02 | A subscriber can see a cook's weekly menu, price and rating before subscribing. |
| SUB-AC-03 | A subscriber can record a peanut allergy and Jain; both appear on their daily meals. |
| SUB-AC-04 | A subscription becomes `ACTIVE` only after payment succeeds. |
| SUB-AC-05 | Subscribing to a cook with no spare capacity is refused. |
| SUB-AC-06 | When two subscribers race for the last slot, exactly one subscription is created. |
| SUB-AC-07 | A group owner can add a member; each member gets a lunch per working day, counted against capacity. |
| SUB-AC-08 | No dinner or breakfast option is offered anywhere. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-01 | "Near" definition; launch city |
| **Q-02** (P1) | One lunch per working day? Price per meal × days or flat monthly? |
| Q-03 | Switch cook or cancel mid-month; refund or credit |
| Q-04 | Group: payer, address, per-member needs and skips |
| Q-05 | Dietary needs list; cook declares what they can meet |
| Q-34 | Working days and holidays |
| **Q-39** (new) | When a cook is full, refuse or offer a waitlist? |
| **Q-40** (new) | Does a subscription renew automatically at the end of the month? |
| **Q-41** (new) | Is a "month" a calendar month or 30 days from the start date? How is a mid-month start priced? |

## 10. Dependencies

- Depends on MOD-01, MOD-02 (menu, price, location), MOD-06 (spare capacity, ranking), MOD-11 (rating), MOD-13 (payment).
- Used by MOD-04, MOD-05, MOD-06, MOD-11.

## 11. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| SUB-SEC-01 | A subscriber can see and change only their own subscriptions and dietary profile. A group member sees only groups they belong to. | SEC-B02 |
| SUB-SEC-02 | Dietary needs can reveal health (allergies) and religion (Jain). They are treated as sensitive: shown to a cook only for meals that cook prepares. How consent is taken is **Q-52**. | SEC-B04, Q-52 |
| SUB-SEC-03 | The subscriber's exact location is used for search on the server and is not shown to cooks. | SEC-B03 |
| SUB-SEC-04 | The amount to pay is calculated on the server. An amount sent by the app is ignored. | SEC-B10 |
| SUB-SEC-05 | Group invites cannot be guessed and expire. Who may add or remove members is **Q-04**. | SEC-B09, Q-04 |

## 12. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| SUB-WF-01 step 3 | Show spare capacity and diet match in search results |
| SUB-WF-05 step 4 | Interim group rules: one payer, one address, one lunch per member (until Q-04) |
| SUB-EC-02 | Refuse a subscription if the cook is full on any day of the period (until Q-15 / Q-39) |
