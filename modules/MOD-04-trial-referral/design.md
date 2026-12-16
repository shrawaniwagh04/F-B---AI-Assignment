# MOD-04 PRM — Free Trial & Referral: Design

| Field | Value |
|---|---|
| Module | MOD-04 · Code `PRM` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

A new customer gets **one** free lunch from a cook of their choice. Eligibility is checked against identity keys (phone, device) of every earlier trial, so a new account on the same phone or device is refused. A subscriber has a referral code; when a referred friend's first paid subscription activates, the referrer gets a credit.

## 2. Spec Deltas (v0.3)

None of D-08 to D-22 settles Q-06, Q-07 or Q-08. D-16 (Mon–Fri) sets which days a trial can be on.

## 3. Interim Defaults

| Q | Default | Setting |
|---|---|---|
| Q-06 | 1 free lunch on a chosen working day whose cut-off has not passed, up to 14 days ahead. No payment details. Dabba pays the cook's own price for it | `prm.trialMeals = 1`, `prm.trialMaxDaysAhead = 14` |
| Q-07 | Refused if **any** of the person's `PHONE` or `DEVICE` keys matches a key recorded on an earlier trial. Address is not a key | `prm.trialKeys = ["PHONE","DEVICE"]` |
| Q-08 | ₹100 credit to the **referrer** when the friend's first **paid** subscription activates (due amount > 0). Friend gets nothing | `prm.referralRewardPaise = 10000`, `prm.referralRewardTo = "REFERRER"` |
| Q-42 | Referral rejected if the friend shares any identity key with the referrer; one referral per friend | — |

## 4. Data Model

```sql
CREATE TABLE trial (
  id           INTEGER PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES user(id),
  cook_id      INTEGER NOT NULL REFERENCES cook_profile(user_id),
  address_id   INTEGER NOT NULL REFERENCES saved_address(id),
  start_date   TEXT NOT NULL,
  end_date     TEXT NOT NULL,                -- same as start_date when trialMeals = 1
  status       TEXT NOT NULL CHECK (status IN ('ACTIVE','ENDED','CONVERTED')),
  granted_at   TEXT NOT NULL,
  converted_subscription_id INTEGER REFERENCES subscription(id)
);

CREATE TABLE trial_identity (                -- keys captured at grant time (PRM-WF-01 step 5)
  trial_id    INTEGER NOT NULL REFERENCES trial(id),
  kind        TEXT NOT NULL CHECK (kind IN ('PHONE','DEVICE','PAYMENT')),
  value_hash  TEXT NOT NULL,
  PRIMARY KEY (trial_id, kind, value_hash)
);
CREATE INDEX trial_identity_lookup ON trial_identity(kind, value_hash);

CREATE TABLE trial_refusal (                 -- abuse visibility for ops (PRM-SEC-01)
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, matched_kind TEXT NOT NULL,
  matched_trial_id INTEGER, created_at TEXT NOT NULL
);

CREATE TABLE referral_code (
  user_id    INTEGER PRIMARY KEY REFERENCES user(id),
  code       TEXT NOT NULL UNIQUE,           -- 10 chars, Crockford base32, random
  created_at TEXT NOT NULL
);

CREATE TABLE referral (
  id            INTEGER PRIMARY KEY,
  referrer_id   INTEGER NOT NULL REFERENCES user(id),
  referee_id    INTEGER NOT NULL UNIQUE REFERENCES user(id),   -- one referral per friend
  status        TEXT NOT NULL CHECK (status IN ('PENDING','QUALIFIED','REWARDED','REJECTED')),
  reject_reason TEXT,                        -- SELF_REFERRAL | ...
  reward_paise  INTEGER,
  reward_to     TEXT,                        -- REFERRER | REFEREE | BOTH
  qualified_at  TEXT,
  qualifying_subscription_id INTEGER REFERENCES subscription(id),
  ledger_entry_ids_json TEXT,
  created_at    TEXT NOT NULL
);
```

Trial meals live in `meal` (MOD-06) with `trial_id` set and `subscription_id` NULL.

## 5. Logic

### 5.1 Eligibility (PRM-RL-01)
`eligibility(userId)` returns `{ eligible, reason }`:
1. User has ever had a subscription in `ACTIVE` or `ENDED` → `ALREADY_CUSTOMER` (PRM-EC-03).
2. User has a `trial` row → `TRIAL_USED` (PRM-AC-02).
3. For each of the user's `identity_key` rows whose kind is in `prm.trialKeys`: if a `trial_identity` row has the same kind and hash → `TRIAL_USED_BY_SAME_PERSON` (PRM-AC-03, PRM-EC-01). Insert `trial_refusal`.

The Customer app calls `GET /trial/eligibility` to decide whether to show "Try 1 lunch free".

### 5.2 Start trial (PRM-WF-01)
`POST /trials { cookId, date, addressId }`, in one `BEGIN IMMEDIATE` transaction:
1. Re-run eligibility (inside the transaction, so two parallel requests cannot both pass).
2. `date` is a working day, `now < cook.cutoffAt(cookId, date)`, and within `prm.trialMaxDaysAhead`.
3. Address within `sub.searchRadiusKm` of the cook.
4. Insert `trial` (`ACTIVE`, `granted_at = now`) and copy the user's current identity keys into `trial_identity`. Recorded **at grant**, not at end, so a second trial cannot run in parallel.
5. `ord.assignMeal({ trialId, subscriberId, cookId, date, addressId, priceFromCurrent })` with status `SCHEDULED`. Capacity refusal rolls back everything → `409 CAPACITY_FULL` (PRM-EC-05, PRM-RL-02).

The trial meal stores the cook's current price split so MOD-13 can pay the cook (Section 5.5).

### 5.3 Trial end (PRM-WF-02)
Job `trialEnd` (19:00 daily): trials whose `end_date ≤ today` and are `ACTIVE` → `ENDED`; add a notification "Liked your lunch? Subscribe to <cook>" with a link to SUB-S03.
Listener on `subscription.activated`: if the owner has a trial `ENDED` within 30 days → `CONVERTED`, store the subscription id. Reporting only.

### 5.4 Referral (PRM-WF-03)
1. `GET /me/referral` creates the code on first call; link `/customer/signup?ref=<code>`.
2. `POST /auth/signup` (MOD-01) accepts optional `referralCode`. After the user is created, `prm.recordReferral(code, newUserId)`:
   - unknown code → ignored (sign-up still succeeds);
   - referrer = referee, or they share any `PHONE`/`DEVICE` key hash → insert with `REJECTED`, `SELF_REFERRAL` (Q-42);
   - else `PENDING`.
3. Listener on `subscription.activated`: if the owner is a referee with a `PENDING` referral and the activating purchase had `due_paise > 0` → `QUALIFIED`, then in the same transaction `fin.postReferralReward(referralId, toUserId, amount)` → `REWARDED` with the ledger entry ids (PRM-RL-03, PRM-AC-05).

Rewards are granted only by this server-side listener; no API lets an app trigger them (PRM-SEC-04).

### 5.5 Money for trial meals
A delivered trial meal is not charged to anyone. MOD-13 posts `COOK_EARNING` (cook's own price) and `TRIAL_COST` (Dabba's cost) for it. A trial meal that fails or is unfulfilled posts nothing. See FIN design.

## 6. API

| Method & path | Roles | Body | Result |
|---|---|---|---|
| `GET /trial/eligibility` | SUBSCRIBER | — | `{ eligible, reason }` |
| `POST /trials` | SUBSCRIBER | `{ cookId, date, addressId }` | trial + meal, or 422 `TRIAL_NOT_ELIGIBLE` / 409 |
| `GET /trials/mine` | SUBSCRIBER | — | trial with meal status |
| `GET /me/referral` | SUBSCRIBER | — | `{ code, link, referrals: [{ status, rewardPaise }] }` |
| `GET /ops/trials` | OPS | `?status=` | list |
| `GET /ops/trial-refusals` | OPS | `?from=&to=` | refusals with matched key kind |
| `GET /ops/referrals` | OPS, FINANCE | `?status=` | list |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| Listen `subscription.activated` | Trial conversion; referral qualification |
| Job `trialEnd` | 19:00 daily |

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| PRM-S01 | Customer | Cook page banner | "Try 1 lunch free" (only if eligible) |
| PRM-S02 | Customer | Start trial | Date picker (open working days), address, confirm |
| PRM-S03 | Customer | Trial refused | "A free trial has already been used on this phone or device." |
| PRM-S04 | Customer | Refer a friend | Code, share link, list of referrals with status and reward |
| PRM-S05 | Ops | Trials & referrals | Trials, refusals (abuse patterns), referrals |

## 9. Security

| Spec control | Design |
|---|---|
| PRM-SEC-01 | Refusals logged in `trial_refusal` and visible to ops. Rate limiting is out of this design (essentials only) |
| PRM-SEC-02 | Keys stored only as SHA-256 hashes |
| PRM-SEC-03 | 10-character random base32 codes (about 50 bits) |
| PRM-SEC-04 | Reward only from the server listener |

## 10. Acceptance Criteria → Tests

| AC | Test (`prm.test.js`) |
|---|---|
| PRM-AC-01 | New subscriber → eligible; `POST /trials` creates trial + 1 meal |
| PRM-AC-02 | Same account again → 422 `TRIAL_USED` |
| PRM-AC-03 | New account, same device id → 422 `TRIAL_USED_BY_SAME_PERSON`; refusal row written |
| PRM-AC-04 | Trial meal appears in the cook's list for that date and counts in `ord.committed` |
| PRM-AC-05 | Referee signs up with code, buys a paid subscription → referral `REWARDED`, `REFERRAL_REWARD` ledger entry of 10000 paise to referrer |
| extra | Two parallel trial requests from new accounts on the same device → exactly one trial |
| extra | Referee sharing a device with referrer → `REJECTED` |

## 11. Open Items

Q-06, Q-07, Q-08, Q-42 use defaults. Using a payment-method key (`PAYMENT`) needs Q-06 to require payment details upfront; the table already allows it.
