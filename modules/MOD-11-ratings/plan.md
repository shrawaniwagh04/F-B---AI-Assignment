# MOD-11 RAT — Ratings: Build Plan

| Field | Value |
|---|---|
| Module | MOD-11 · Code `RAT` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

The person who received a delivered lunch rates the cook who actually made it (1–5 stars, optional comment), once per meal, editable within 7 days. Keep a per-cook summary, show "New" for cooks without ratings, and tell ORD to rebuild the cook's rank.

No v0.3 decision changes this module; Q-26, Q-50 and Q-60 use defaults.

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-06 ORD | Meal status, current `cook_id`, `rating.changed` listener (ORD-T-12) |
| MOD-03 SUB | Search and cook page show the rating |

## 3. Build Order

1. Schema → 2. Rate and summary → 3. Display → 4. Cook and ops views → 5. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| RAT-T-01 | Migration `011_rat.sql`: `rating` (unique per meal, score 1–5, comment ≤ 500, `hidden`), `rating_summary` | `server/migrations/011_rat.sql` | design 4 | ORD-T-01 |
| RAT-T-02 | Setting `rat.windowDays = 7` | `server/seed/settings.js` | design 3 | CORE-T-04 |
| RAT-T-03 | `ratingView(cookId)` → `{ average, count }` or `{ label: "New", count: 0 }`; replace the SUB search and cook-page stub | `modules/rat/service.js` | RAT-WF-02, RAT-RL-03, FR-62 | RAT-T-01 |
| RAT-T-04 | `PUT /meals/:id/rating { score, comment? }`: own meal, `DELIVERED`, within window (else 422 "Report a problem instead"); `cook_id` = meal's current cook; one transaction upserts and recomputes the summary from rows; publish `rating.changed` | `service.js`, `routes.js` | RAT-WF-01, RAT-RL-01, -02, RAT-EC-01, -02, -03, RAT-SEC-01, Q-50 default | RAT-T-03 |
| RAT-T-05 | `GET /meals/:id/rating` (own), `GET /cooks/:id/ratings` (summary + recent comments, initial only, hidden comments left out) | `routes.js` | RAT-WF-03 | RAT-T-04 |
| RAT-T-06 | `GET /cook/ratings` (scores and comments, no subscriber identity) | `routes.js` | RAT-SEC-03, Q-60 default | RAT-T-04 |
| RAT-T-07 | Ops: `GET /ops/ratings?cookId&maxScore`, `PATCH /ops/ratings/:id { hidden }` (score still counts) | `routes.js` | RAT-SEC-02 | RAT-T-04 |
| RAT-T-08 | Screens RAT-S01 (rate lunch, prompted on first app open after delivery, shows backup cook name), RAT-S02 (rating in search and cook page), RAT-S03 (cook's ratings), RAT-S04 (ops, low first, hide) | `web/src/customer/`, `web/src/cook/ratings/`, `web/src/ops/ratings/` | design 8 | RAT-T-05 – T-07 |
| RAT-T-09 | Tests in `rat.test.js` (Section 5) | `modules/rat/rat.test.js` | RAT-AC-01 – 05 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| RAT-AC-01 | Delivered meal → rating 5 → 200 | RAT-T-04 |
| RAT-AC-02 | Meal moved to backup cook B → rating counts for B, not A | RAT-T-04 |
| RAT-AC-03 | Ratings 5 and 3 → 4.0, count 2; edit 3 → 5 → 5.0, count 2 | RAT-T-04 |
| RAT-AC-04 | Cook with no ratings → search shows `label: "New"` | RAT-T-03 |
| RAT-AC-05 | `FAILED` meal → 422 | RAT-T-04 |
| extra | Another subscriber rating my meal → 403 | RAT-T-04 |
| extra | `rating.changed` → that cook's `cook_rank` row updated | RAT-T-04, ORD-T-12 |

## 6. Settings

| Key | Default |
|---|---|
| `rat.windowDays` | 7 |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-26 | 1–5 stars per delivered meal; riders not rated |
| Q-50 | Only the meal's own subscriber; trial meals can be rated |
| Q-60 | Cooks see scores and comments without names |

## 8. Done When

- All RAT-AC tests pass.
- Search and ranking use real ratings (SUB and ORD stubs removed).
