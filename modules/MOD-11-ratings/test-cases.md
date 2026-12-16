# MOD-11 RAT — Ratings: Test Cases

| Field | Value |
|---|---|
| Module | MOD-11 · Code `RAT` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/rat/rat.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `RAT-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security, P3 = interim default (**Until Q-xx**). No v0.3 decision covers ratings, so scale, who may rate and the 7-day window are **Until Q-26 / Q-50 / Q-60**.

## 2. Test Data

| Name | Setup |
|---|---|
| `cookA` | Has no ratings |
| `cookB` | Backup cook |
| `cookN` | New cook, no ratings |
| `sub1` | Delivered meals `m1`, `m2` from `cookA` on Mon and Tue; `m3` `FAILED`; `m4` moved to `cookB` and delivered |
| `grp` | Group: owner `own1`, member `mem1`; each has a delivered meal |
| `sub2` | Another subscriber |
| Clock | Wednesday 2026-12-16 14:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| RAT-TC-01 | Rate a delivered lunch | RAT-AC-01, RAT-WF-01 | API | P1 | `m1` delivered | `sub1`: `PUT /meals/m1/rating {score: 5, comment: "Lovely dal"}` | 200; rating stored against `cookA` |
| RAT-TC-02 | Backup-cooked meal counts for the backup cook | RAT-AC-02, RAT-RL-01, RAT-EC-01 | API | P1 | `m4` made by `cookB` | Rate `m4` 4 | `cookB` count +1 and average includes 4; `cookA` unchanged |
| RAT-TC-03 | Average and count update | RAT-AC-03, RAT-WF-02 | API | P1 | — | Rate `m1` 5, `m2` 3 | `cookA` average 4.0, count 2 |
| RAT-TC-04 | Edit rating replaces old value | RAT-AC-03, RAT-RL-02, RAT-EC-03 | API | P1 | After RAT-TC-03 | `PUT /meals/m2/rating {score: 5}` | Average 5.0, count still 2 |
| RAT-TC-05 | Cook with no ratings shows "New" | RAT-AC-04, RAT-RL-03 | API | P1 | `cookN` 0 ratings | `sub1`: `GET /cooks/search` | `cookN` row has `label: "New"`, no average and not 0 |
| RAT-TC-06 | Failed meal cannot be rated | RAT-AC-05, RAT-EC-02 | API | P1 | `m3` `FAILED` | Rate `m3` | 422; points to reporting an incident |
| RAT-TC-07 | Undelivered statuses cannot be rated | RAT-AC-05 | API | P1 | Meals in `SCHEDULED`, `SKIPPED`, `UNFULFILLED`, `CANCELLED_LATE` | Rate each | 422 for each |

### 3.2 Rules, edge cases and defaults

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| RAT-TC-08 | Score must be 1–5 whole stars | Until Q-26 | API | P3 | — | Scores 0, 6, 3.5, "x" | 400 each; 1 and 5 accepted |
| RAT-TC-09 | One rating per meal | RAT-RL-02, Until Q-26 | Unit | P2 | `m1` rated | Rate `m1` twice more | One row for `m1`; latest value kept |
| RAT-TC-10 | Group member rates own meal; owner cannot rate member's | Until Q-50 | API | P3 | `grp` | `mem1` rates own meal; `own1` rates `mem1`'s meal | First 200; second 403 |
| RAT-TC-11 | Trial meal can be rated | Until Q-50 | API | P3 | Delivered trial meal | Rate it | 200 |
| RAT-TC-12 | Rating window 7 days | design 3 (`rat.windowDays`) | API | P3 | `m1` dated Mon 2026-12-14 | Rate on Mon 2026-12-21; rate on Tue 2026-12-22 | First 200; second 422 |
| RAT-TC-13 | Rating change updates ranking | RAT-WF-02 step 3, plan extra | Unit | P2 | — | Rate `m1` | `rating.changed` published after commit; `cookA`'s `cook_rank` row updated |
| RAT-TC-14 | Customer sees average and count | RAT-WF-03 | API | P2 | After RAT-TC-03 | `GET /cooks/:cookA` and search | Average 4.0 and count 2 on both |
| RAT-TC-15 | Cook sees own ratings without names | RAT-WF-03, RAT-SEC-03, Until Q-60 | API | P3 | After RAT-TC-01 | `cookA`: `GET /cook/ratings` | Scores and comments; no subscriber name or id |
| RAT-TC-16 | Ops sees all ratings with subscriber | RAT-WF-03 | API | P2 | — | `ops1`: `GET /ops/ratings?maxScore=2` | All low ratings with subscriber |
| RAT-TC-17 | Ops hides a comment | design Section 6 | API | P2 | — | `PATCH /ops/ratings/:id {hidden: true}`; customer reads cook ratings | Comment not shown to customers; score still counts |
| RAT-TC-18 | Riders are not rated | Until Q-26 | Unit | P3 | — | Look for a rider rating route or field | None |
| RAT-TC-19 | Customer sees first-name initial only | design Section 6 | API | P2 | — | `GET /cooks/:id/ratings` | Each comment shows an initial only |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| RAT-TC-20 | Cannot rate someone else's meal | RAT-SEC-01 | API | P2 | `sub2` rates `m1` | 403 |
| RAT-TC-21 | Non-subscribers cannot rate | RAT-SEC-01 | API | P2 | Cook and rider tokens on `PUT /meals/m1/rating` | 403 |
| RAT-TC-22 | Comment cannot carry script | RAT-SEC-02 | Web | P2 | Comment `<img src=x onerror=alert(1)>`; open cook page | Shown as text; no script runs |

## 4. Coverage

| AC | Test cases |
|---|---|
| RAT-AC-01 | RAT-TC-01 |
| RAT-AC-02 | RAT-TC-02 |
| RAT-AC-03 | RAT-TC-03, RAT-TC-04 |
| RAT-AC-04 | RAT-TC-05 |
| RAT-AC-05 | RAT-TC-06, RAT-TC-07 |

## 5. Not Tested

| Item | Why |
|---|---|
| Effect of rating on search order | MOD-06 ranking tests (ORD-TC-08) |
