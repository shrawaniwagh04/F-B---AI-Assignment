# Spec conformance — cross-cutting checks

Apply the sections that touch the module under review. Each check names where the rule is written; cite that source in the finding.

## 1. Time and cut-off (DESIGN.md §2, D-02, D-10, D-16, CHG-RL-02)

- [ ] No `new Date()`, `Date.now()` or client-supplied time in rules: `grep -rn "new Date(\|Date.now(" server/src/modules/<code>`. Every use must be formatting-only or go through `core/clock.js`.
- [ ] Cut-off computed as cook start − `cutoff.minutesBeforeCooking`, read from settings at call time — not a literal 15.
- [ ] Boundary: a request **at** `cutoffAt` is refused (`>=`, not `>`). Look for a test at exactly HH:MM:00.
- [ ] Working days are Mon–Fri via `core/calendar.js`; public holidays are **not** excluded.
- [ ] Dates stored `YYYY-MM-DD` IST, instants UTC ISO text.
- [ ] Time-dependent tests set the fake clock.

## 2. Money (DESIGN.md §3, D-09, FIN-RL-04, SEC-B10)

- [ ] All amounts integer paise, columns `_paise`, fields `…Paise`; no floats, `* 0.1`, `/ 100` for storage, `toFixed`.
- [ ] Commission 10% added **on top** of the cook price (customer pays price + 10%; cook gets price).
- [ ] Amounts computed on the server; any amount in the request body is ignored.
- [ ] Rounding only through `core/money.js` (half-up to the paisa, Q-51 default).
- [ ] Payment success only from the gateway's signed callback.
- [ ] Billable decisions use `chg.billable(meal)` (CHG-RL-05), not a local copy of the rule.

## 3. Meal status and module boundaries (CLAUDE.md, DESIGN.md §1, §6.1)

- [ ] Only ORD writes `meal.status`: `grep -rn "UPDATE meal" server/src/modules` outside `ord/` is a finding.
- [ ] Transitions are ones the ORD status machine allows; refused transitions give `INVALID_STATE`.
- [ ] Modules call each other's service objects, not HTTP and not each other's repos/tables directly.
- [ ] Routes are thin: no business rule in `routes.js`.

## 4. Transactions and concurrency (DESIGN.md §3, ORD-AC-03, SUB-AC-06, BKP-AC-02)

- [ ] Every check-then-write (capacity, cut-off, payment, idempotent action) is inside `tx.immediate`, and the row is **re-read inside** the transaction.
- [ ] No `await` inside `tx.immediate`.
- [ ] A concurrency test with a second connection exists where the spec has a race AC.

## 5. Append-only records (DESIGN.md §3, SEC-B07)

- [ ] Every append-only table in the module's design has `-- @append-only <table>` in its migration.
- [ ] No code issues UPDATE/DELETE on them; corrections are new rows with `created_by`.
- [ ] Refused requests are logged where the spec says so (e.g. `meal_change` with `accepted = 0`).

## 6. Auth, ownership and data per role (DESIGN.md §8, SEC-B01–B03, module SEC-nn)

- [ ] Every route except `POST /auth/*` has `auth()` and `guard(...)` with exactly the roles design.md §6 lists.
- [ ] Ownership checked in the service (own meal, own subscription, own cook id, rider's own run) — test with another user of the same role → 403/404.
- [ ] Cooks never receive subscriber names, phones or addresses; riders only today's run. Check the response shape, not just the screen.
- [ ] Uploads JPEG/PNG ≤ 5 MB, served through an authorised route.
- [ ] No `dangerouslySetInnerHTML` in the module's screens.

## 7. Idempotency (DESIGN.md §4, SEC-B11)

- [ ] Payments, refunds, payouts, rider actions, box movements carry an `idempotencyKey` or phone-made UUID with a unique index.
- [ ] A repeat returns the first result (same status and body), not a 409 and not a second row.
- [ ] Jobs use a `run_key` so a restart never repeats work (NFR-03).

## 8. Settings and interim defaults (DESIGN.md §5, §9, CLAUDE.md)

- [ ] Every interim default in design.md §3 / DESIGN.md §9 for this module is a key in `server/seed/settings.js` with the documented default, range and a description citing the Q-xx.
- [ ] Code reads it with `settings.get()` at call time; changing the setting changes behaviour without a restart (the "no code change" ACs, e.g. CHG-AC-06).
- [ ] No hard-coded literal duplicates a setting value.

## 9. API contract (DESIGN.md §4, design.md §6)

- [ ] Method, path, roles, request fields and response fields match design.md §6 (camelCase, `…Paise`, `…Local`).
- [ ] Error codes and HTTP statuses match the design (409 for cut-off/capacity/duplicate/state, 422 for business refusal) and use the `{ error: { code, message, details } }` shape via `AppError`/`fail`.
- [ ] `details` carries what the design promises (e.g. `lateCancelAllowed`, `chargePaise`).
- [ ] Lists paginate `{ items, nextCursor }`.

## 10. Events and jobs (DESIGN.md §6, design.md §7)

- [ ] Every event the design says the module publishes is published, with the documented payload, **after** commit.
- [ ] Every event it consumes has a handler registered in `init()`; a failing handler can't undo the publisher.
- [ ] Every job in the design is registered with the right schedule and setting-driven time.

## 11. Traceability and documents

- [ ] Each AC has at least one passing test; test names carry the TC id.
- [ ] Every ticked box in `tasks.md` has its code and passing tests; `modules/TASKS.md` Done count matches.
- [ ] Stubs this slot should remove (PLAN.md §4) are gone; stubs still needed are still there.
- [ ] Spec deltas (v0.3) are followed, not the older spec text.
- [ ] No untraced rule, limit or status; anything the documents don't settle is marked `TBD Q-xx` and listed for MODULES.md §5.2.
