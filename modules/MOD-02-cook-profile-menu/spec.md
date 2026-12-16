# MOD-02 COOK — Cook Profile, Menu & Pricing: Specification

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A2 Cook (write), A1 Customer (read) |
| Status | Draft |

## 1. Purpose

Let a home cook publish what they will cook each week, how many meals they can make, and what they charge. Other modules read these values: subscribers see the menu and price (MOD-03), and allocation never goes above capacity (MOD-06, MOD-07).

## 2. Scope

| In scope | Out of scope |
|---|---|
| Cook profile, including kitchen location | Cook onboarding, verification, hygiene (Section 8) |
| Weekly menu | Daily order list for the cook (MOD-06) |
| Declared capacity | Reporting "cannot cook today" (MOD-07) |
| Cook's own price and price history | Payouts (MOD-13) |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-20 | Cook publishes their menu for the week `[01:51]` |
| FR-21 | Cook declares how many meals they can make `[01:51]` |
| FR-22 | Never assign more than declared capacity (enforced in MOD-06; capacity value owned here) |
| FR-23, BR-04 | Cook sets and changes their own prices; Dabba does not control pricing `[02:27]` |
| FR-01 | "Near" search needs the cook's kitchen location (derived) |
| FR-62 | New cooks must get a fair chance, so the join date is kept (derived) |
| D-04 | 10% commission per meal (how it applies to the price: Q-16a) |

## 4. Workflows

### COOK-WF-01 Maintain profile
1. The cook enters their name and kitchen address.
2. The system stores the kitchen location for "near" search (definition of near: **Q-01**).
3. The system records `joinedAt`, used by MOD-06 to give new cooks a chance (FR-62).

### COOK-WF-02 Publish weekly menu
1. The cook enters the menu for each working day of the coming week (**working days: Q-34**).
2. The format of the menu (one dish per day for all, or choices) is **TBD Q-14**.
3. The cook publishes. The menu becomes visible to subscribers and prospects in the Customer app (FR-04).
4. The deadline for publishing next week's menu, and whether it can change mid-week, are **TBD Q-14**.

### COOK-WF-03 Declare capacity
1. The cook enters the number of meals they can make (**per day or per week: Q-15**).
2. Validation: a whole number, 0 or more.
3. If the new value is **lower** than the meals already committed for any future day, the system does not silently drop meals. What happens is **TBD Q-15**; until decided, the system refuses the reduction and shows how many meals are already committed.
4. The saved value is the hard limit used by MOD-06 and MOD-07 (BR-03).

### COOK-WF-04 Set or change price
1. The cook enters their price (**price basis, per meal or per month: Q-02**).
2. The system saves a new `PriceVersion` with an effective date. Old versions are kept.
3. Which subscribers the new price applies to (next month only, or immediately) is **TBD Q-16b** (conflict C-4).
4. The Customer app shows the price the subscriber will pay. Whether 10% commission is inside that price or added on top is **TBD Q-16a**.

## 5. Data

### CookProfile
| Field | Notes |
|---|---|
| cookId | Linked to MOD-01 `User` with role `COOK` |
| displayName | |
| kitchenAddress, kitchenLocation | Used by FR-01 search |
| dietaryCapabilities | Which needs the menu can meet, for example Jain (**Q-05**) |
| joinedAt | Used for FR-62 |
| status | `ACTIVE` \| `INACTIVE` |

### WeeklyMenu
| Field | Notes |
|---|---|
| cookId, weekStartDate | One per cook per week |
| days[] | Per working day: dish(es) (**shape TBD Q-14**) |
| publishedAt | |

### Capacity
| Field | Notes |
|---|---|
| cookId | |
| value | Whole number ≥ 0 |
| period | `DAY` or `WEEK` (**Q-15**) |
| effectiveFrom | |

### PriceVersion
| Field | Notes |
|---|---|
| cookId | |
| amount | Indian rupees |
| basis | Per meal or per month (**Q-02**) |
| effectiveFrom | Rule for existing subscribers **Q-16b** |

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| COOK-RL-01 | Only the cook sets their price. Ops cannot change a cook's price. | BR-04 |
| COOK-RL-02 | Capacity is the upper limit for all meal assignment, including backup. | BR-03, FR-31 |
| COOK-RL-03 | Price changes keep history. Money already taken in advance is not re-priced until Q-16b is answered. | FR-23, C-4 |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| COOK-EC-01 | Cook lowers capacity below current commitments | Refused until Q-15 is decided (COOK-WF-03 step 3) |
| COOK-EC-02 | Cook does not publish next week's menu | Subscribers see no menu for that week; alert to ops is part of Q-28 |
| COOK-EC-03 | Cook sets capacity to 0 | Allowed; no new meals are assigned. Existing commitments follow COOK-EC-01 |
| COOK-EC-04 | Cook changes price while subscribers have paid in advance | Follows Q-16b; no change to paid amounts until decided |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| COOK-AC-01 | A cook can publish a weekly menu, and a subscriber can see it in the Customer app. |
| COOK-AC-02 | A cook can set capacity; a negative or non-whole value is refused. |
| COOK-AC-03 | Lowering capacity below meals already committed is refused, with the committed count shown. |
| COOK-AC-04 | A cook can change their price; the old price stays in history with its dates. |
| COOK-AC-05 | An ops user cannot change a cook's price. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-01 | Definition of "near" |
| Q-02 | Price basis: per meal × days, or flat monthly |
| Q-05 | Must a cook declare which dietary needs their menu meets? |
| Q-14 | Menu shape, publishing deadline, mid-week changes |
| Q-15 | Capacity per day or week; changing it after subscribers sign up |
| Q-16a | Commission taken from the cook's price or added on top |
| **Q-16b** (P1) | When does a price change apply to existing subscribers? |
| Q-34 | What is a working day? |

## 10. Dependencies

- Depends on MOD-01 (cook account).
- Used by MOD-03 (menu, price, location), MOD-06 and MOD-07 (capacity), MOD-13 (price for settlement).

## 11. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6.

| ID | Control | Ref |
|---|---|---|
| COOK-SEC-01 | Only the cook can change their own menu, capacity and price. The server checks that the cook owns the record. | SEC-B02, BR-04 |
| COOK-SEC-02 | Every price and capacity change is written to the audit log with who, when, old value and new value, because both affect money and allocation. | SEC-B07 |
| COOK-SEC-03 | The kitchen is a private home. Who may see the exact kitchen address (subscribers, or only riders on pickup) is **Q-57**. Until decided, subscribers see only area and distance. | SEC-B03, Q-57 |
| COOK-SEC-04 | Menu text is checked and encoded before it is shown in other apps, so it cannot carry script. | SEC-B09 |
| COOK-SEC-05 | Cook bank details for payouts are handled in MOD-13, not here. | FIN-SEC-04 |

## 12. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| COOK-WF-03 step 3 | Refuse a capacity reduction below booked meals until Q-15 is answered |
| COOK-WF-01 step 3 | Store `joinedAt` to support FR-62 |
