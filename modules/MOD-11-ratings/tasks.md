# MOD-11 RAT — Ratings: Task List

| Field | Value |
|---|---|
| Module | MOD-11 · Code `RAT` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 12 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 9 build tasks · 7 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Rate and summary → 3. Display → 4. Cook and ops views → 5. Screens.

## 2. Tasks

- [ ] **RAT-T-01** Migration `011_rat.sql`: `rating` (unique per meal, score 1–5, comment ≤ 500, `hidden`), `rating_summary` — needs ORD-T-01
- [ ] **RAT-T-02** Setting `rat.windowDays = 7` — needs CORE-T-04
- [ ] **RAT-T-03** `ratingView(cookId)` → `{ average, count }` or `{ label: "New", count: 0 }`; replace the SUB search and cook-page stub — needs RAT-T-01
- [ ] **RAT-T-04** `PUT /meals/:id/rating { score, comment? }`: own meal, `DELIVERED`, within window (else 422 "Report a problem instead"); `cook_id` = meal's current cook; one transaction upserts and recomputes the summary from rows; publish `rating.changed` — needs RAT-T-03
- [ ] **RAT-T-05** `GET /meals/:id/rating` (own), `GET /cooks/:id/ratings` (summary + recent comments, initial only, hidden comments left out) — needs RAT-T-04
- [ ] **RAT-T-06** `GET /cook/ratings` (scores and comments, no subscriber identity) — needs RAT-T-04
- [ ] **RAT-T-07** Ops: `GET /ops/ratings?cookId&maxScore`, `PATCH /ops/ratings/:id { hidden }` (score still counts) — needs RAT-T-04
- [ ] **RAT-T-08** Screens RAT-S01 (rate lunch, prompted on first app open after delivery, shows backup cook name), RAT-S02 (rating in search and cook page), RAT-S03 (cook's ratings), RAT-S04 (ops, low first, hide) — needs RAT-T-05 – T-07
- [ ] **RAT-T-09** Tests in `rat.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/rat/rat.test.js` unless the task says otherwise.

- [ ] **RAT-AC-01** Delivered meal → rating 5 → 200 (RAT-T-04)
- [ ] **RAT-AC-02** Meal moved to backup cook B → rating counts for B, not A (RAT-T-04)
- [ ] **RAT-AC-03** Ratings 5 and 3 → 4.0, count 2; edit 3 → 5 → 5.0, count 2 (RAT-T-04)
- [ ] **RAT-AC-04** Cook with no ratings → search shows `label: "New"` (RAT-T-03)
- [ ] **RAT-AC-05** `FAILED` meal → 422 (RAT-T-04)
- [ ] **Extra** Another subscriber rating my meal → 403 (RAT-T-04)
- [ ] **Extra** `rating.changed` → that cook's `cook_rank` row updated (RAT-T-04, ORD-T-12)

## 4. Done When

- [ ] All RAT-AC tests pass.
- [ ] Search and ranking use real ratings (SUB and ORD stubs removed).
