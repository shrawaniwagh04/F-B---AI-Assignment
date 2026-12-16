# MOD-11 RAT — Ratings: Design

| Field | Value |
|---|---|
| Module | MOD-11 · Code `RAT` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

After a lunch is delivered, the person who received it can give the cook who made it 1–5 stars and an optional comment, and change it later. Each cook has a summary (average, count) that is updated in the same transaction and read by search (MOD-03) and ranking (MOD-06). A cook with no ratings shows "New".

## 2. Spec Deltas (v0.3)

None of D-08 to D-22 changes this module. Q-26 and Q-50 are still open; defaults below.

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-26 | 1–5 whole stars, **per delivered meal**; riders are not rated |
| Q-50 | Only the meal's `subscriber_id` (each group member rates their own lunch); trial meals can be rated |
| Q-60 | Cooks see scores and comments without names |
| (window) | A meal can be rated until 7 days after its date (`rat.windowDays = 7`) |

## 4. Data Model

```sql
CREATE TABLE rating (
  id            INTEGER PRIMARY KEY,
  meal_id       INTEGER NOT NULL UNIQUE REFERENCES meal(id),   -- one rating per meal (RAT-RL-02)
  cook_id       INTEGER NOT NULL REFERENCES cook_profile(user_id),  -- meal.cook_id at rating time
  subscriber_id INTEGER NOT NULL REFERENCES user(id),
  score         INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment       TEXT,                                -- max 500
  hidden        INTEGER NOT NULL DEFAULT 0,          -- ops can hide abusive comments (score still counts)
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);
CREATE INDEX rating_cook ON rating(cook_id, created_at);

CREATE TABLE rating_summary (
  cook_id     INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
  count       INTEGER NOT NULL,
  sum         INTEGER NOT NULL,
  average     REAL,                                  -- NULL when count = 0 → shown as "New"
  updated_at  TEXT NOT NULL
);
```

## 5. Logic

### 5.1 Rate (RAT-WF-01)
`PUT /meals/:id/rating { score, comment? }` (create or replace):
1. Meal belongs to the caller (`subscriber_id = me`), status `DELIVERED`, `date ≥ today − rat.windowDays`. A `FAILED` or other non-delivered meal → `422 INVALID_STATE` with "Report a problem instead" (RAT-EC-02, RAT-AC-05).
2. `cook_id` = the meal's **current** `cook_id`, so a backup-cooked meal counts for the backup cook (RAT-RL-01, RAT-EC-01).
3. In one transaction: upsert `rating`; recompute that cook's summary from `rating` rows (`COUNT`, `SUM`, `AVG`), so an edit replaces the old score (RAT-EC-03).
4. Publish `rating.changed { cookId }` → MOD-06 rebuilds the cook's rank.

### 5.2 Display (RAT-WF-02, RAT-WF-03)
`ratingView(cookId)` → `{ average: 4.6, count: 38 }` or `{ label: "New", count: 0 }` (RAT-RL-03). Average shown to one decimal.

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `PUT /meals/:id/rating` | SUBSCRIBER | `{ score, comment? }` | rating |
| `GET /meals/:id/rating` | SUBSCRIBER (own) | — | rating or 404 |
| `GET /cooks/:id/ratings` | SUBSCRIBER | `limit, cursor` | summary + recent comments (first name initial only) |
| `GET /cook/ratings` | COOK | `limit, cursor` | own summary + scores and comments, no names |
| `GET /ops/ratings` | OPS | `cookId?, maxScore?` | all ratings with subscriber |
| `PATCH /ops/ratings/:id` | OPS | `{ hidden }` | rating |

## 7. Events and Jobs

`rating.changed` → MOD-06. No jobs. The Customer app prompts "How was lunch?" on the first app open after a meal is delivered.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| RAT-S01 | Customer | Rate lunch | Cook name (backup cook if so), dish, 5 stars, comment |
| RAT-S02 | Customer | Cook rating (in SUB-S01/S02) | "★ 4.6 (38)" or "New" |
| RAT-S03 | Cook | My ratings | Average, count, recent scores and comments |
| RAT-S04 | Ops | Ratings | Low ratings first, hide comment |

## 9. Security

| Spec control | Design |
|---|---|
| RAT-SEC-01 | Only the meal's own subscriber, only for a delivered meal: one rating per real lunch, so ratings cannot be stuffed |
| RAT-SEC-02 | Length limit, React escaping |
| RAT-SEC-03 | Cook API never returns subscriber identity (Q-60 default) |

## 10. Acceptance Criteria → Tests

| AC | Test (`rat.test.js`) |
|---|---|
| RAT-AC-01 | Delivered meal → `PUT rating 5` → 200 |
| RAT-AC-02 | Meal moved to backup cook B → rating counts in B's summary, not A's |
| RAT-AC-03 | Ratings 5 then 3 on two meals → average 4.0, count 2; edit 3→5 → 5.0, count 2 |
| RAT-AC-04 | Cook with no ratings → search shows `label: "New"` |
| RAT-AC-05 | `FAILED` meal → 422 |
| extra | Another subscriber rating my meal → 403 |

## 11. Open Items

Q-26, Q-50, Q-60 use defaults.
