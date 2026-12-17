# Dabba — Task Tracker (all modules)

| Field | Value |
|---|---|
| Parent | [`PLAN.md`](PLAN.md) (build slots, migration order, stubs, test approach) |
| Baseline | `requirement.md` v0.3 |
| Status | Slots 0–7 done (IAM-T-19 waits for slot 8; FIN-T-16's month-end screen and the BKP-AC-04 alert wait for slot 13); slot 8 next |

Each module keeps its own checklist in `tasks.md` next to its `plan.md`. This file holds the core foundation checklist and the progress table. Update the **Done** column when a module's checklist changes.

## 1. Progress

| Slot | Module | Task list | Tasks | Tests | Done |
|---|---|---|---|---|---|
| 0 | Core | [Section 2](#2-core-foundation-core-t) | 15 | — | 15 / 15 |
| 1 | MOD-01 IAM | [tasks](MOD-01-identity-accounts/tasks.md) | 20 | 5 | 19 / 20 |
| 2 | MOD-02 COOK | [tasks](MOD-02-cook-profile-menu/tasks.md) | 17 | 8 | 17 / 17 |
| 3 | MOD-03 SUB | [tasks](MOD-03-discovery-subscription/tasks.md) | 19 | 11 | 19 / 19 |
| 4 | MOD-05 CHG | [tasks](MOD-05-subscription-changes/tasks.md) | 15 | 10 | 15 / 15 |
| 5 | MOD-06 ORD | [tasks](MOD-06-daily-orders-capacity/tasks.md) | 18 | 9 | 18 / 18 |
| 6 | MOD-13 FIN | [tasks](MOD-13-payments-payouts-reconciliation/tasks.md) | 17 | 10 | 13 / 17 |
| 7 | MOD-07 BKP | [tasks](MOD-07-cook-unavailability-backup/tasks.md) | 14 | 9 | 14 / 14 |
| 8 | MOD-08 DLV | [tasks](MOD-08-delivery-rider/tasks.md) | 21 | 10 | 0 / 21 |
| 9 | MOD-09 BOX | [tasks](MOD-09-steel-box-tracking/tasks.md) | 11 | 6 | 0 / 11 |
| 10 | MOD-10 CMP | [tasks](MOD-10-service-failures-compensation/tasks.md) | 14 | 9 | 14 / 14 |
| 11 | MOD-04 PRM | [tasks](MOD-04-trial-referral/tasks.md) | 11 | 8 | 1 / 11 |
| 12 | MOD-11 RAT | [tasks](MOD-11-ratings/tasks.md) | 9 | 7 | 0 / 9 |
| 13 | MOD-12 OPS | [tasks](MOD-12-ops-alerts/tasks.md) | 14 | 8 | 0 / 14 |
| | **Total** | | **215** | **110** | **131 / 215** |

Tasks built outside their module's slot are listed in `PLAN.md` Section 2 and marked in each list.

## 2. Core Foundation (`CORE-T`)

- [x] **CORE-T-01** Server scaffold: `package.json` (Node ≥ 22.5 for `node:sqlite`, Express), `app.js` route mounting under `/api/v1`, start script, `node --test` runner
- [x] **CORE-T-02** `core/db.js`: open SQLite, `PRAGMA foreign_keys = ON`, `tx.immediate(fn)` helper (`BEGIN IMMEDIATE … COMMIT`, rollback on throw), migration runner (files in order at start-up), helper to add no-update/no-delete triggers; `000_core.sql` with `setting`, `setting_history`, `domain_event`, `job_run`, `notification`
- [x] **CORE-T-03** `core/clock.js`: `now()` in UTC, IST helpers; replaceable in tests
- [x] **CORE-T-04** `core/settings.js`: typed schema per key (description, range), cached reads, write with `setting_history`, change event
- [x] **CORE-T-05** `core/errors.js`: `AppError(code, status, details)`, shared codes, validation helper, error-mapper middleware giving `{error:{code,message,details}}`
- [x] **CORE-T-06** `core/bus.js`: publish after commit, in-process handlers, failing handler logged only, every event written to `domain_event`
- [x] **CORE-T-07** `core/jobs.js`: 60-second tick, job registry, `job_run` with `run_key` so a job runs once per key, catch-up after restart
- [x] **CORE-T-08** `core/money.js`: integer paise only, `roundHalfUp`, rupee formatting
- [x] **CORE-T-09** `core/calendar.js`: IST dates, `isWorkingDay` (Mon–Fri, holidays not excluded), `workingDays(from, to)`, month bounds, "N working days ago"
- [x] **CORE-T-10** `core/geo.js`: haversine km, rounding to 0.1
- [x] **CORE-T-11** `core/notify.js`: in-app feed (`notification`), `GET /me/notifications`, mark read; dev OTP to the server log
- [x] **CORE-T-12** Upload helper: JPEG/PNG only, ≤ 5 MB, stored outside the web root, served through an authorised route
- [x] **CORE-T-13** Test harness: fresh database per test file, fake clock, HTTP helper, factories (user, cook, subscription, meal), login helper
- [x] **CORE-T-14** Web scaffold: one React + Vite build, route areas `/customer`, `/cook`, `/rider`, `/ops`, API client with Bearer token, auth context, money and IST date formatting, PWA plugin for `/rider`
- [x] **CORE-T-15** Seed runner and `seed/settings.js` (every module adds its keys); `npm run seed` builds the dev data set

**Build notes (slot 0):**

- `000_core.sql` user-id columns (`setting.updated_by`, `setting_history.changed_by`, `notification.user_id`, `upload.owner_id`) are plain integers, not `REFERENCES user(id)` as in DESIGN.md Section 5: `user` is created later in `001_iam.sql`, and SQLite refuses every insert into a table whose foreign key names a missing table.
- `core/auth.js` provides `auth()` and `guard()` with a pluggable session resolver; until IAM-T-06 installs the real one, every request gets 401. Tests use `useTestAuth()` from `server/test/harness.js`.
- CORE-T-13: the factory registry is in place; the `user`, `cook`, `subscription` and `meal` factories and the real login helper are added with IAM, COOK, SUB and ORD.
- Settings keys live in `server/seed/settings.js`; only `cutoff.minutesBeforeCooking` exists so far. Each module adds its keys in its slot.
- Uploads: `POST /api/v1/uploads` (multipart field `file`) and `GET /api/v1/uploads/:id` (uploader, OPS, FINANCE, or a module's access rule via `addAccessRule`).
- Scheduler: missed daily/weekly/monthly runs from the last 7 days are caught up after a restart; a job that has never run starts with today's run only; a failed run is retried up to 3 times.

**Build notes (slot 1, IAM):**

- `auth()` stays in `core/auth.js` with a pluggable resolver; IAM's `init()` installs `modules/iam/session.js` `resolveToken`. `req.user` is `{ id, role, app, sessionId }`.
- Harness: `setupTest()` now resets the session resolver *before* bootstrap (it used to wipe IAM's), captures every OTP (`lastOtp(phone)`), and offers `login(http, user)` and the `user` factory.
- `GET /admin/users/:id` (OPS, FINANCE) added for IAM-S06 and IAM-AC-04 (named in IAM design Section 10, not in its API table).
- Seed: ops login `+919800000001`; the code is printed to the server log.

**Build notes (slot 2, COOK):**

- Cook profile: created by the `user.created` listener after commit (decided 2026-12-16, review SC-01); `ensureProfile()` also makes it on the cook's first visit if the listener did not run. IAM design 5.5 and IAM-T-12 reworded.
- Activation needs location, address, area, capacity, price, not a menu (decided 2026-12-16); COOK-TC-23 reworded. Auto-activation happens only when a write completes the profile, so a cook hidden by ops stays hidden.
- Stubs live in `server/src/modules/ord/stub.js` (`maxCommittedFrom`, tests override with `setStub`) and `server/src/modules/rat/stub.js` (rating "New", added here rather than in SUB-T-05 because the cook page shows it).
- Core: `CAPACITY_BELOW_COMMITTED` (409) added to `core/errors.js`; settings accept `pattern` for string keys; `guard()` middleware carries `.roles` (route audit in COOK-TC-10).
- Harness: `cook` factory (complete, ACTIVE profile; `complete: false` for an empty one). IAM-TC-10 now runs.
- Web: `leaflet` and `react-leaflet` added for the kitchen map pin (COOK design 11).

**Build notes (slot 3, SUB + ORD-T-01–06 + FIN-T-01–04 + PRM-T-01):**

- Migrations `003_sub.sql`, `004_prm.sql`, `005_ord.sql`, `013_fin.sql`. `meal.code` is `UNIQUE (date, code)`, not `UNIQUE`: the code uses a daily sequence (ORD design 4 vs 5.2, doc conflict). `meal_event.meal_id` has no foreign key, so released `HELD` rows keep their history. `saved_address.deleted_at` added: deleting hides an address that meals still refer to.
- ORD: `modules/ord/status.js` (`transition`, the only writer of `meal.status`), `capacity.js` (`tryAssign` and wrappers, `committed`, `spare`, `maxCommittedFrom`), `meals.js` (box code, diet snapshot). COOK now reads the real `maxCommittedFrom`; `ord/stub.js` is gone. `ord.rankScore` is a stub in `ord/service.js` until ORD-T-12. BKP installs its unavailability check through `ord.setUnavailabilityCheck` (slot 7).
- FIN: `modules/fin/ledger.js` (`post` refuses unbalanced lines, idempotency keys, `creditBalance`, `postAdvance`), `core/payments/` (adapter + `MockGateway`, HMAC-SHA256 signature in `x-mock-signature`, secret `DABBA_MOCK_GATEWAY_SECRET`), `modules/fin/payments.js` (create payment, webhook, late success → re-hold or full refund; the late-success part is FIN-T-05, ticked in slot 6 with its test). `app.js` keeps the raw request body for signature checks. Mock checkout page: `GET /api/v1/payments/mock/checkout/:orderId`.
- SUB: diet mismatch answers 422 `DIET_MISMATCH` (design) where SUB-TC-19 says 400 (doc conflict). Invites are bound to the invited phone number; an unknown, used, expired or someone else's token all give 404. An overlap with any member's pending or active subscription gives 409 `DUPLICATE`.
- Harness: `address`, `meal` (fixture rows) and `subscription` (real purchase path, activated) factories.
- Web: customer screens SUB-S01–S08 in `web/src/customer/sub/`, ops SUB-S09 in `web/src/ops/subscriptions/`.

**Build notes (slot 4, CHG + ORD-T-08):**

- ORD-T-08 pulled forward from slot 5: CHG-AC-06 needs `meal.cutoff_at` to follow a start-time or `cutoff.minutesBeforeCooking` change. Meals not yet locked (`HELD`, `SCHEDULED`, `SKIPPED`, `PAUSED`) take the new cut-off from tomorrow; today's never moves.
- Core fix: `settings.set()` now clears its cache before the after-commit handlers run, so a `setting.changed` listener reads the new value.
- `meal_change.meal_id` has no foreign key (like `meal_event`). Late cancel without `confirmCharge` answers 422 `CHARGE_NOT_CONFIRMED` with `chargePaise`, and the request is recorded as refused.
- Pause: days without a meal (before a member's start) are listed in `notPaused` with reason `NO_MEAL`. Resume also returns `late[]` for days whose cut-off passed.
- CHG-TC-11 (rider run, settlement), CHG-TC-19 (credit) and CHG-TC-26/27 are finished in the DLV, FIN and ORD test files.

**Build notes (slot 5, ORD):**

- `lockMeals` is scheduled `{ everyMinutes: 1 }`, so each minute's run has a `job_run` key (ORD-TC-17, TC-18); the query itself catches up everything overdue.
- Cook day list: "to cook" also counts meals already handed over (`OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED`), so the number does not drop once riders collect; `final` = the day's cut-off has passed.
- Ranking reads ratings through `rat/stub.js` `ratingStats()` (tests stand in data with `setRatingStats`) until RAT-T-03. The cache is rebuilt for all cooks at once, since the mean is shared.
- ORD-TC-13 and TC-23 (backup) are written in `bkp.test.js` (slot 7). `ord.test.js` uses a database file so ORD-TC-04 and TC-26 can open extra connections.

**Build notes (slot 6, FIN):**

- Settlement runs at `fin.dailySettlementTime` for every final, unsettled meal dated up to that day (catches up missed days); a meal turning final after that time is settled by the `meal.statusChanged` listener. Cancelled meals (`CANCELLED_BY_OPS`, `CANCELLED_LATE`) settle with their day, not at once. The payer's party is the subscription owner (one payer, Q-04).
- Payouts: deductions and earnings count in the week they are posted (`created_at`), so a deduction posted after Monday's run falls into next week (FIN-TC-19). A week's net subtracts payouts still `PENDING`, so an unpaid week is not paid twice.
- Refunds take an optional `idempotencyKey` from the screen (one per form); without it each call is a new refund, still capped by the credit. `GET /fin/subscribers/:id/credit` is added for FIN-S07 (derived from the screen's contents).
- `ledger_txn.note` holds the reason of a reversal and the reference of a payout (FIN-TC-37); the design's data model has no column for them.
- FIN-T-16 is built except FIN-S06 month end (needs FIN-T-14, slot 13). FIN-TC-07, 20, 27 wait for reconciliation (slot 13); FIN-TC-11, 12 for MOD-10 incidents (slot 10). FIN-TC-24 tests the posting only; the referral flow is PRM (slot 11).
- CHG-TC-11 and TC-19 now also check the settlement amounts.

**Build notes (slot 7, BKP):**

- ORD's `setUnavailabilityCheck` stub is replaced by BKP's check. GET /meals and the subscription detail show `backup` / `unfulfilled` through an ORD read hook (`setBackupInfo`).
- Main reason for `UNFULFILLED` is the last filter that emptied the list; if every remaining candidate's `tryAssign` fails, the reason is `NO_CAPACITY`.
- Manual assignment: `dlv.deliverBy` (12:30, D-18) is added now as a setting, because BKP needs it before DLV exists. `GET /ops/meals/:id/candidates` is added for BKP-S05 (derived from the screen's contents).
- Drop-outs count reports by `reported_at` within 30 days and leave out `DEACTIVATED` rows (analyst proposal). A `DEACTIVATED` day off cannot be withdrawn.
- ORD-TC-13 and TC-23 are now real tests in `bkp.test.js`. BKP-TC-03 sends both reports at once over HTTP; the server handles them one at a time, so true interleaving is not exercised.
- The `NO_BACKUP` alert (BKP-TC-06, BKP-AC-04) is only the `meal.unfulfilled` event until OPS-T-05 (slot 13).

## 3. Stubs to Remove

From `PLAN.md` Section 4. The product is not done while any remains.

- [x] `ord.maxCommittedFrom()` returns 0. Used by COOK capacity reduction; removed by ORD-T-05 (slot 3).
- [x] `ord.rankScore()` returns 0. Used by SUB search order; removed by ORD-T-12 (slot 5).
- [ ] Rating summary returns "New". Used by SUB search, cook page; removed by RAT-T-03 (slot 12).
- [ ] Alerts not raised (events only logged). Used by BKP, DLV, BOX, CMP, FIN, COOK; removed by OPS-T-05 (slot 13).
