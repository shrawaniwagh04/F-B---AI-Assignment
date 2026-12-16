# MOD-07 BKP — Cook Unavailability & Backup: Design

| Field | Value |
|---|---|
| Module | MOD-07 · Code `BKP` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

A cook reports one or more days off. For each affected meal the system at once picks the **nearest** active cook whose capabilities meet the meal's dietary needs and who has spare capacity, and moves the meal there inside the capacity transaction. Meals no cook can take become `UNFULFILLED`, are not charged, and raise a high-severity ops alert. Ops can then assign by hand, still within capacity.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| BKP-WF-02 step 4 (Q-19a) | D-13: **nearest** cook with spare capacity | Sort candidates by distance; ranking only breaks ties |
| BKP-WF-03 step 3 (Q-19b, P1) | D-14: customer gets a **refund for that meal** | `UNFULFILLED` is not billable; MOD-13 returns the meal price (form per Q-13 default: credit) |
| BKP-RL-02, step 2 | D-15: cooks who don't match the diet are skipped, even if nearer | Diet filter before distance |
| BKP-RL-05, C-3 | D-19: customer pays the original price; backup cook gets their own price; Dabba absorbs the difference | Meal keeps `meal_price_paise`; `current_cook_price_paise` = backup cook's current price |
| BKP-RL-03, BR-01 | D-05: capacity wins over the lunch guarantee | No capacity override anywhere |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-19c | Distance from the meal's **delivery address** (`bkp.distanceFrom`) |
| (new) | Candidates further than `bkp.maxDistanceKm = 8` are not used (delivery would be late); set to 0 to disable |
| Q-18 | No minimum notice; dates from today up to 60 days ahead |
| Q-45 | Subscriber is told, not asked; cannot refuse in v1 |
| Q-61 | Withdrawing a report does not bring meals back; it only makes the cook available again for new assignments |
| Q-37 | Ops can report a day off on a cook's behalf (recorded as reported by ops) |

## 4. Data Model

```sql
CREATE TABLE cook_unavailability (
  id           INTEGER PRIMARY KEY,
  cook_id      INTEGER NOT NULL REFERENCES cook_profile(user_id),
  date         TEXT NOT NULL,
  reason       TEXT NOT NULL CHECK (reason IN ('SICK','GAS_EMPTY','FESTIVAL','OTHER','DEACTIVATED')),
  note         TEXT,
  reported_at  TEXT NOT NULL,
  reported_by  INTEGER NOT NULL REFERENCES user(id),
  status       TEXT NOT NULL CHECK (status IN ('ACTIVE','WITHDRAWN')),
  withdrawn_at TEXT,
  processed_at TEXT                                -- backup run finished
);
CREATE UNIQUE INDEX unavail_active ON cook_unavailability(cook_id, date) WHERE status = 'ACTIVE';

CREATE TABLE backup_assignment (                   -- insert only; one row per decision
  id               INTEGER PRIMARY KEY,
  meal_id          INTEGER NOT NULL REFERENCES meal(id),
  unavailability_id INTEGER REFERENCES cook_unavailability(id),
  original_cook_id INTEGER NOT NULL,
  backup_cook_id   INTEGER,                        -- NULL when UNFULFILLED
  distance_km      REAL,
  candidates_json  TEXT NOT NULL,                  -- cooks considered and why each was dropped
  method           TEXT NOT NULL CHECK (method IN ('AUTO','OPS_MANUAL')),
  reason_not_assigned TEXT CHECK (reason_not_assigned IN ('NO_DIET_MATCH','NO_CAPACITY','NONE_IN_RANGE','NO_ACTIVE_COOK')),
  decided_at       TEXT NOT NULL,
  decided_by       INTEGER REFERENCES user(id)     -- NULL = system
);
CREATE INDEX backup_meal ON backup_assignment(meal_id);
```

## 5. Logic

### 5.1 Report (BKP-WF-01)
`POST /cook/unavailability { dates[], reason, note }`:
1. Each date: working day, `today ≤ date ≤ today + 60`, not already reported. Duplicates are ignored.
2. Insert one row per date (BKP-EC-04), then run 5.2 for each date, in date order. Same-day and after-cut-off reports are accepted (BKP-EC-01).
3. Publish `cook.unavailable { cookId, date, mealsAffected }` (ops alert "cook drop-out").
4. Response: per date, how many meals moved and how many are unfulfilled.

### 5.2 Automatic backup (BKP-WF-02)

```
runBackup(unavailabilityId):
  meals = cook's meals on date with status IN (SCHEDULED, LOCKED)
  sort meals: most restrictive diet first (fewest matching cooks), then by meal id
  for each meal:                                       -- one BEGIN IMMEDIATE per meal
    cands = cook.activeCooks()
            − original cook − cooks with ACTIVE unavailability on date
    drop cooks where not cook.dietMatches(c, meal.diet)          → NO_DIET_MATCH   (D-15)
    drop cooks where ord.spare(c, date) = 0                      → NO_CAPACITY     (D-05)
    drop cooks where distance(c.kitchen, meal.address) > maxKm   → NONE_IN_RANGE
    sort by distance asc, then cook_rank.score desc              (D-13)
    for c in cands:
      if ord.tryAssign(tx, c, date, {forBackup, allowAfterCutoff}) ok:
         ord.moveToCook(tx, meal, c, 'AUTO')   -- cook_id=c, cutoff_at from c,
                                               -- current_cook_price_paise = c's current price (D-19)
         insert backup_assignment(backup_cook_id=c, distance, candidates)
         break
    if none: ord.transition(meal, UNFULFILLED); insert backup_assignment(reason = main reason)
  mark unavailability processed_at
  publish meal.reassigned / meal.unfulfilled (one event per meal)
```

- Restrictive meals first means a Jain, no-peanut meal does not lose the only matching slot to a meal any cook could make.
- Each meal is its own transaction; if two cooks drop out at once, their runs interleave safely and no backup cook goes above capacity (BKP-EC-02, BKP-AC-02).
- The meal keeps `original_cook_id` and `meal_price_paise` (BKP-AC-06, D-19).
- The main reason for `UNFULFILLED` is the last filter that emptied the list (for example a Jain meal where only non-Jain cooks have room → `NO_DIET_MATCH`, BKP-EC-03).

### 5.3 No backup (BKP-WF-03)
`UNFULFILLED` → not billable; MOD-13 credits the meal price (D-14). Event `meal.unfulfilled` → ops alert `NO_BACKUP` (HIGH), merged per cook and date.

**Ops manual assignment:** `POST /ops/meals/:id/assign { cookId }` for a meal in `SCHEDULED`, `LOCKED` or `UNFULFILLED` (before 12:30): runs the same diet check and `ord.tryAssign(..., {forBackup, allowAfterCutoff})`. Capacity refusal → `409 CAPACITY_FULL` (OPS-AC-05). Diet mismatch → `422 DIET_MISMATCH` (no override). `UNFULFILLED → LOCKED`. Recorded with `method = OPS_MANUAL`, `decided_by`.

### 5.4 Tell the subscriber (BKP-WF-04)
In-app notification and a banner on the meal in the calendar:
- moved: "Your cook is unavailable on Wed 17 Dec. Your lunch comes from <backup display name> (<area>). Dish: <backup's dish>. You pay the same."
- unfulfilled: "No cook could make your lunch on Wed 17 Dec. You won't be charged; ₹110 is returned to your Dabba balance."

`GET /meals` includes `backup: { fromCookName, reason }` or `unfulfilled: true` (BKP-AC-05).

### 5.5 Other triggers
- `user.deactivated` for a cook → create `DEACTIVATED` unavailability rows for every future working day with meals and run 5.2 (IAM-EC-03).
- `subscription.activated` → if any new meal falls on a day the cook already reported off, run 5.2 for those meals.

### 5.6 Withdraw (BKP-WF-05)
`POST /cook/unavailability/:id/withdraw` → `WITHDRAWN`. Meals already moved or unfulfilled stay as they are (Q-61 default). The cook can take new meals on that date again.

## 6. API

| Method & path | Roles | Body | Result |
|---|---|---|---|
| `POST /cook/unavailability` | COOK | `{ dates[], reason, note }` | per-date result |
| `GET /cook/unavailability` | COOK | — | own reports |
| `POST /cook/unavailability/:id/withdraw` | COOK | — | report |
| `POST /ops/cooks/:id/unavailability` | OPS | `{ dates[], reason, note }` | same as cook report, `reported_by` = ops |
| `GET /ops/unavailability` | OPS | `date` | reports with moved / unfulfilled counts |
| `GET /ops/backup-assignments` | OPS, FINANCE | `date, cookId?` | decisions with candidates |
| `POST /ops/meals/:id/assign` | OPS | `{ cookId }` | meal, or 409 / 422 |
| `GET /ops/cooks/:id/dropouts` | OPS | — | count in last 30 days (Q-18) |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| `cook.unavailable` | Per date |
| `meal.reassigned` | `{ mealId, originalCookId, backupCookId, distanceKm }` |
| `meal.unfulfilled` | `{ mealId, reason }` |
| Listen | `user.deactivated`, `subscription.activated` |

Settings: `bkp.distanceFrom = "DELIVERY_ADDRESS"`, `bkp.maxDistanceKm = 8`.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| BKP-S01 | Cook | Can't cook | Date picker (multi), reason buttons (Sick, Gas empty, Festival, Other), note; result "12 lunches moved to other cooks, 2 could not be placed" |
| BKP-S02 | Cook | My days off | List with Withdraw |
| BKP-S03 | Customer | Meal banner | Backup or no-lunch message (5.4) |
| BKP-S04 | Ops | Drop-outs today | Cook, reason, moved / unfulfilled, links |
| BKP-S05 | Ops | Assign by hand | For an unfulfilled meal: diet, address; candidate cooks with distance and spare; Assign (refused when full) |

## 9. Security

| Spec control | Design |
|---|---|
| BKP-SEC-01 | Cook route uses `req.user.id`; ops route records `reported_by` |
| BKP-SEC-02 | Backup cook sees the meal like any of their own meals (code, diet), plus "backup" flag |
| BKP-SEC-03 | Manual assignment recorded in `backup_assignment` with `decided_by`; passes `tryAssign` |

## 10. Acceptance Criteria → Tests

| AC | Test (`bkp.test.js`) |
|---|---|
| BKP-AC-01 | Cook A (10 meals) reports Wed → every meal is on another cook or `UNFULFILLED`; no ops call made |
| BKP-AC-02 | A and B (10 meals each) report same day; C has spare 6, D spare 6 → C and D end at capacity exactly; 8 `UNFULFILLED` |
| BKP-AC-03 | Jain + peanut meal; nearest cook has room but no JAIN capability → skipped; goes to farther matching cook or `UNFULFILLED` |
| BKP-AC-04 | `UNFULFILLED` → `chg.billable` false; alert `NO_BACKUP` open |
| BKP-AC-05 | `GET /meals` as subscriber shows backup cook name or `unfulfilled: true` |
| BKP-AC-06 | Moved meal: `original_cook_id` = A, `meal_price_paise` unchanged, `current_cook_price_paise` = backup's price |
| extra | Nearest wins: candidates 2 km (rank 3.9) and 4 km (rank 4.8) → 2 km chosen |
| extra | Ops manual assign to a full cook → 409 |

## 11. Open Items

Q-18, Q-19c, Q-45, Q-61 use defaults. `bkp.maxDistanceKm` is a design proposal (not in the call) to confirm.
