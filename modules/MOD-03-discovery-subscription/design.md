# MOD-03 SUB — Discovery & Subscription: Design

| Field | Value |
|---|---|
| Module | MOD-03 · Code `SUB` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

A subscriber searches cooks within a radius, opens a cook's page (menu, price, rating), records dietary needs, and buys a calendar-month lunch subscription for themselves or a group. Buying holds capacity on every working day of the period, then hands off to MOD-13 for payment. Payment success activates the subscription; failure or timeout releases the hold.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| SUB-WF-04 step 2 (Q-02) | D-08: per-meal price × working days | `amount = members × workingDays × mealPrice` |
| SUB-WF-04 step 2 (Q-16a) | D-09: `mealPrice = cookPrice + 10%` | Price split frozen on the subscription |
| SUB-WF-04 step 5 (Q-16b) | D-12: price change applies from the next month | Subscription stores the price version it was bought at; renewals take the current price |
| Q-34 | D-16: Mon–Fri, holidays not excluded | `calendar.workingDays(from, to)` = Mon–Fri |
| Q-02 "one lunch per working day" | D-07, FR-02: lunch only, one per working day | No meal-type field anywhere (SUB-AC-08) |
| `Subscription.status = PAUSED` | Pause is per meal (MOD-05) | `PAUSED` removed from subscription status |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-01 | Within 5 km straight-line of the kitchen (`sub.searchRadiusKm`) |
| Q-03 | No subscriber cancel or switch mid-month in v1; ops can end a subscription (Section 5.7) |
| Q-04 | One payer (owner), one delivery address, one lunch per member per working day, each member has their own dietary profile |
| Q-05 | Fixed list; warning in search; subscribing to a non-matching cook needs an explicit "I understand" tick |
| Q-39 | Refuse when the cook is full on any day of the period; no waitlist |
| Q-40 | No auto-renew; "Renew for next month" offered from the 25th |
| Q-41 | Calendar month; mid-month start pays only the working days left |
| Q-13 | Subscriber's credit balance is used first on any purchase |

## 4. Data Model

```sql
CREATE TABLE saved_address (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES user(id),
  label       TEXT NOT NULL,                 -- "Office", "Home"
  address     TEXT NOT NULL,
  lat REAL NOT NULL, lng REAL NOT NULL,
  drop_note   TEXT,                          -- "Leave at reception, 3rd floor" (FR-42)
  reception_only INTEGER NOT NULL DEFAULT 0, -- riders not allowed past reception
  created_at  TEXT NOT NULL
);

CREATE TABLE dietary_need (
  user_id   INTEGER NOT NULL REFERENCES user(id),
  code      TEXT NOT NULL,                   -- JAIN | VEG | PEANUT | TREE_NUT | DAIRY | GLUTEN | SOY | SESAME | EGG
  PRIMARY KEY (user_id, code)
);
CREATE TABLE dietary_note (
  user_id   INTEGER PRIMARY KEY REFERENCES user(id),
  note      TEXT,                            -- free text, max 200
  updated_at TEXT NOT NULL
);

CREATE TABLE subscription (
  id                 INTEGER PRIMARY KEY,
  owner_id           INTEGER NOT NULL REFERENCES user(id),
  cook_id            INTEGER NOT NULL REFERENCES cook_profile(user_id),
  period_month       TEXT NOT NULL,          -- 'YYYY-MM'
  start_date         TEXT NOT NULL,
  end_date           TEXT NOT NULL,          -- last day of period_month
  address_id         INTEGER NOT NULL REFERENCES saved_address(id),
  price_version_id   INTEGER NOT NULL REFERENCES price_version(id),
  cook_price_paise   INTEGER NOT NULL,       -- frozen (D-12)
  commission_paise   INTEGER NOT NULL,       -- frozen (D-09)
  meal_price_paise   INTEGER NOT NULL,       -- cook + commission
  diet_mismatch_ack  INTEGER NOT NULL DEFAULT 0,
  renewed_from_id    INTEGER REFERENCES subscription(id),
  status             TEXT NOT NULL CHECK (status IN ('PENDING_PAYMENT','ACTIVE','ENDED','CANCELLED')),
  cancel_reason      TEXT,                   -- PAYMENT_FAILED | HOLD_EXPIRED | OPS_ENDED
  created_at         TEXT NOT NULL,
  activated_at       TEXT
);
CREATE INDEX sub_owner ON subscription(owner_id, period_month);
CREATE INDEX sub_cook  ON subscription(cook_id, period_month, status);

CREATE TABLE subscription_member (           -- owner is always a member
  subscription_id  INTEGER NOT NULL REFERENCES subscription(id),
  user_id          INTEGER NOT NULL REFERENCES user(id),
  from_date        TEXT NOT NULL,            -- first meal date for this member
  status           TEXT NOT NULL CHECK (status IN ('PENDING_PAYMENT','ACTIVE','CANCELLED')),
  PRIMARY KEY (subscription_id, user_id)
);

CREATE TABLE subscription_purchase (         -- the unit MOD-13 collects payment for
  id               INTEGER PRIMARY KEY,
  subscription_id  INTEGER NOT NULL REFERENCES subscription(id),
  kind             TEXT NOT NULL CHECK (kind IN ('INITIAL','ADD_MEMBER')),
  member_ids_json  TEXT NOT NULL,            -- members covered by this purchase
  working_days     INTEGER NOT NULL,
  meals            INTEGER NOT NULL,         -- members × working days
  gross_paise      INTEGER NOT NULL,         -- meals × meal_price
  credit_applied_paise INTEGER NOT NULL,
  due_paise        INTEGER NOT NULL,         -- gross − credit
  hold_expires_at  TEXT NOT NULL,
  status           TEXT NOT NULL CHECK (status IN ('PENDING','PAID','FAILED','EXPIRED')),
  created_at       TEXT NOT NULL
);

CREATE TABLE group_invite (
  id               INTEGER PRIMARY KEY,
  owner_id         INTEGER NOT NULL REFERENCES user(id),
  subscription_id  INTEGER REFERENCES subscription(id),   -- NULL while building a new purchase
  phone            TEXT NOT NULL,
  token_hash       TEXT NOT NULL UNIQUE,
  expires_at       TEXT NOT NULL,            -- 72 hours
  accepted_by      INTEGER REFERENCES user(id),
  accepted_at      TEXT
);
```

The spec's `Group` entity is folded into `subscription_member`: a group is a subscription with more than one member. Renewal copies the members.

## 5. Logic

### 5.1 Search (SUB-WF-01)
`GET /cooks/search?addressId=` (or `lat,lng`):
1. `cook.activeCooks()` → keep those with `haversine(kitchen, point) ≤ sub.searchRadiusKm`.
2. For each: `distanceKm`, `mealPricePaise` (current price), rating summary (MOD-11, "New" if count 0), `spareNext5` = lowest spare capacity over the next 5 working days (`ord.spare(cookId, date)`), `dietMatch` against the caller's dietary needs, `menuPublished` for this week.
3. Order by `ord.rankScore(cookId)` descending (FR-61, FR-62); cooks with `spareNext5 = 0` go last and show "Full".

### 5.2 Price quote (SUB-WF-04 step 2)
`quote(cookId, members, startDate)`:
1. `start = max(startDate, firstOpenDay)`, where `firstOpenDay` = first working day whose cut-off for this cook has not passed.
2. `end = last day of start's month`. `days = calendar.workingDays(start, end)`; if 0 → `422 NOT_WORKING_DAY`.
3. `price = cook.currentPrice(cookId)`; `gross = members × days × mealPrice`.
4. `credit = min(fin.creditBalance(owner), gross)`; `due = gross − credit`.

Example: cook price ₹100 → meal ₹110. January 2027 from 1 Jan has 21 working days. One member: 21 × 110 = **₹2,310**.

### 5.3 Subscribe (SUB-WF-04)
`POST /subscriptions { cookId, startDate, addressId, memberIds[], dietMismatchAck }`:
1. Validate: every member accepted an invite (or is the owner); address within radius of the cook; if any member's diet doesn't match the cook and `dietMismatchAck` is false → `422 DIET_MISMATCH` with the members and needs.
2. Owner already has a `PENDING_PAYMENT` or `ACTIVE` subscription overlapping the period → `409 DUPLICATE`.
3. In **one** `BEGIN IMMEDIATE` transaction:
   - insert `subscription` (`PENDING_PAYMENT`), members, `subscription_purchase` (`hold_expires_at = now + sub.paymentHoldMinutes`, default 15);
   - for every member × working day call `ord.holdMeal(...)`, which checks capacity and inserts a meal in status `HELD`. Any refusal → roll back the whole transaction → `409 CAPACITY_FULL` with the full dates (SUB-RL-02, SUB-EC-02, SUB-AC-05). Because the transaction holds the write lock, two racing requests for the last slot cannot both pass (SUB-AC-06).
4. If `due = 0` (credit covers it) → activate at once (5.4). Otherwise call `fin.createPayment({ purchaseId, amountPaise: due, idempotencyKey })` → returns the gateway checkout data for the app.

The amount always comes from the server; any amount sent by the app is ignored (SUB-SEC-04).

### 5.4 Activation (payment result)
MOD-13 calls `sub.onPurchasePaid(purchaseId)` from the gateway's verified callback (never from the app, SUB-EC-04):
- In one transaction: purchase `PAID`, subscription and members `ACTIVE`, `activated_at`, `ord.confirmHeld(purchaseId)` turns its `HELD` meals into `SCHEDULED`, `fin` posts the `ADVANCE` and `CREDIT_REDEEMED` entries.
- Publish `subscription.activated` (MOD-04 referral, OPS).

`sub.onPurchaseFailed(purchaseId)` and job `expireHolds` (every minute: purchases `PENDING` with `hold_expires_at < now`): purchase `FAILED` / `EXPIRED`, `ord.releaseHeld(purchaseId)` deletes its `HELD` meals, subscription `CANCELLED` if it was the initial purchase. Payment failure also raises an ops alert via `subscription.paymentFailed` (FIN-WF-01).

**Late success:** if the gateway confirms after the hold expired, MOD-13 tries `ord.holdMeal` again for each meal; if all fit, it activates; if not, it refunds the payment in full and the subscriber is told the cook filled up.

### 5.5 Group (SUB-WF-05)
1. Owner: `POST /groups/invites { phone }` → invite link `/customer/join/<token>` (random 32 bytes, 72 h). The invited person signs up or logs in and accepts.
2. Accepted members can be included in a new subscription (5.3) or added to an active one: `POST /subscriptions/:id/members { userId }` creates an `ADD_MEMBER` purchase for that member's remaining working days, with the same hold-then-pay flow, at the subscription's frozen price.
3. Every member's meal counts against capacity (SUB-AC-07). Each member keeps their own dietary needs, copied onto their own meals.

### 5.6 Dietary needs (SUB-WF-03)
`PUT /me/diet { codes[], note }` replaces the user's needs. Then `ord.refreshDietSnapshots(userId)` rewrites `diet_snapshot` on that user's meals still in `HELD` or `SCHEDULED` (locked meals keep what the cook already saw). `JAIN` implies `VEG`.

### 5.7 End of month, renewal, ops end
- Job `endSubscriptions` (00:10 daily): `ACTIVE` subscriptions with `end_date < today` → `ENDED`.
- `POST /subscriptions/:id/renew` (from day 25): creates the next month's subscription with the same cook, members and address at the **current** price (D-12), via 5.3.
- `POST /ops/subscriptions/:id/end { reason }` (OPS): future meals before their cut-off → `CANCELLED_BY_OPS` (not billable, credited by MOD-13); status `ENDED`, `cancel_reason = OPS_ENDED`.

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `GET /me/addresses` · `POST` · `PUT /:id` · `DELETE /:id` | SUBSCRIBER | address fields | addresses (delete refused if used by an active subscription) |
| `GET /me/diet` · `PUT /me/diet` | SUBSCRIBER | `{ codes[], note }` | needs |
| `GET /cooks/search` | SUBSCRIBER | `addressId` or `lat,lng` | ranked list |
| `GET /cooks/:id` | SUBSCRIBER | — | cook page (MOD-02) |
| `GET /subscriptions/quote` | SUBSCRIBER | `cookId, startDate, members` | quote |
| `POST /subscriptions` | SUBSCRIBER | 5.3 body | `{ subscription, purchase, checkout }` |
| `GET /subscriptions` | SUBSCRIBER | — | mine (as owner or member) |
| `GET /subscriptions/:id` | SUBSCRIBER | — | detail + upcoming meals (MOD-06) + money (MOD-13) |
| `POST /subscriptions/:id/members` | SUBSCRIBER (owner) | `{ userId }` | purchase + checkout |
| `POST /subscriptions/:id/renew` | SUBSCRIBER (owner) | `{ startDate? }` | new subscription + checkout |
| `POST /groups/invites` | SUBSCRIBER | `{ phone }` | `{ link, expiresAt }` |
| `POST /groups/invites/:token/accept` | SUBSCRIBER | — | invite |
| `GET /ops/subscriptions` | OPS, FINANCE | `?cookId=&month=&status=` | list |
| `POST /ops/subscriptions/:id/end` | OPS | `{ reason }` | subscription |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| `subscription.activated` | After 5.4 |
| `subscription.paymentFailed` | From FIN; SUB releases the hold |
| Job `expireHolds` | Every minute |
| Job `endSubscriptions` | 00:10 daily |

Settings: `sub.searchRadiusKm = 5`, `sub.paymentHoldMinutes = 15`, `sub.renewOfferFromDay = 25`.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| SUB-S01 | Customer | Find cooks | Address picker, list: name, area, distance, ₹/meal, rating or "New", diet match badge or warning, "Full" |
| SUB-S02 | Customer | Cook page | Bio, this and next week's menu, price per meal, rating, diet capabilities, "Subscribe" |
| SUB-S03 | Customer | Subscribe | Start date, members, delivery address, quote (days × members × ₹ = total, credit used, to pay), diet warning tick |
| SUB-S04 | Customer | Payment | Gateway checkout (MOD-13), then "Waiting for confirmation…" polling `GET /subscriptions/:id` |
| SUB-S05 | Customer | My subscription | Cook, month, members, status, calendar of meals with status (MOD-06), money summary (MOD-13), Renew button from 25th |
| SUB-S06 | Customer | Dietary needs | Checklist + note, with "Your cook sees these for your meals only" |
| SUB-S07 | Customer | Addresses | List, add with map pin, drop note, "Reception only" |
| SUB-S08 | Customer | Group | Members, invite by phone, pending invites |
| SUB-S09 | Ops | Subscriptions | Filter by cook/month/status, End subscription |

## 9. Security

| Spec control | Design |
|---|---|
| SUB-SEC-01 | Subscription routes check `owner_id = me` or membership; members cannot add members or renew |
| SUB-SEC-02 | Dietary needs go to cooks only as each meal's `diet_snapshot` (MOD-06) |
| SUB-SEC-03 | Search coordinates are never stored with the search or shown to cooks |
| SUB-SEC-04 | Quote and amount computed on the server only |
| SUB-SEC-05 | Invite tokens random 32 bytes, hashed, 72-hour expiry, single use |

## 10. Acceptance Criteria → Tests

| AC | Test (`sub.test.js`) |
|---|---|
| SUB-AC-01 | Cooks at 3 km and 7 km; one `INACTIVE` at 1 km → search returns only the 3 km cook |
| SUB-AC-02 | Cook page returns menu, `mealPricePaise = 11000` for a ₹100 cook, rating |
| SUB-AC-03 | Set PEANUT + JAIN → every created meal's `diet_snapshot` contains both |
| SUB-AC-04 | Subscribe → status `PENDING_PAYMENT`, meals `HELD`; gateway callback → `ACTIVE`, meals `SCHEDULED` |
| SUB-AC-05 | Cook capacity 1 with 1 meal on one day of the month → 409 listing that date; no meals left behind |
| SUB-AC-06 | 10 parallel subscribes for the last slot → exactly 1 subscription with meals |
| SUB-AC-07 | Owner + 2 members → 3 meals per working day, all counted in `ord.committed` |
| SUB-AC-08 | API schema has no meal-type field; UI shows "Lunch" only |
| extra | Mid-month start 18 Jan 2027 → 10 working days × price |
| extra | Hold expires → meals deleted, subscription `CANCELLED` |

## 11. Open Items

Q-01, Q-03, Q-04, Q-05, Q-39, Q-40, Q-41 use defaults. Payment gateway choice is MOD-13.
