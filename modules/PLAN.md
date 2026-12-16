# Dabba — Build Plan (all modules)

| Field | Value |
|---|---|
| Document | Shared build plan |
| Parent | [`MODULES.md`](MODULES.md), [`DESIGN.md`](DESIGN.md), [`../requirement.md`](../requirement.md) **v0.3** |
| Date | 2026-12-16 |
| Status | Draft |

Each module has its own `plan.md` with its tasks, and a `tasks.md` checklist of the same tasks to tick off while building ([`TASKS.md`](TASKS.md) tracks progress across modules). This file holds what they share: the core foundation tasks (`CORE-T-nn`), the build order, the tasks pulled forward from later modules, migration order, temporary stubs and the test approach.

**Rule:** a plan adds no requirements. Every task traces to a spec item (`WF`, `RL`, `EC`, `AC`, `SEC`), a design section, a decision `D-xx`, or an interim default in `DESIGN.md` Section 9.

**Task IDs:** `<CODE>-T-nn` (for example `ORD-T-03`); `CORE-T-nn` for the shared foundation below. Each task row gives files, traces and the tasks it depends on. Each plan ends with an AC → test table; tests are tasks too.

---

## 1. Core Foundation (`CORE-T`)

Built first. Folder layout is in `DESIGN.md` Section 1.1.

| ID | Task | Files | Ref |
|---|---|---|---|
| CORE-T-01 | Server scaffold: `package.json` (Node ≥ 22.5 for `node:sqlite`, Express), `app.js` route mounting under `/api/v1`, start script, `node --test` runner | `server/` | DESIGN 1 |
| CORE-T-02 | `core/db.js`: open SQLite, `PRAGMA foreign_keys = ON`, `tx.immediate(fn)` helper (`BEGIN IMMEDIATE … COMMIT`, rollback on throw), migration runner (files in order at start-up), helper to add no-update/no-delete triggers; `000_core.sql` with `setting`, `setting_history`, `domain_event`, `job_run`, `notification` | `server/src/core/db.js`, `server/migrations/000_core.sql` | DESIGN 3, 5, 6, 7 |
| CORE-T-03 | `core/clock.js`: `now()` in UTC, IST helpers; replaceable in tests | `core/clock.js` | DESIGN 2 |
| CORE-T-04 | `core/settings.js`: typed schema per key (description, range), cached reads, write with `setting_history`, change event | `core/settings.js` | DESIGN 5 |
| CORE-T-05 | `core/errors.js`: `AppError(code, status, details)`, shared codes, validation helper, error-mapper middleware giving `{error:{code,message,details}}` | `core/errors.js` | DESIGN 4 |
| CORE-T-06 | `core/bus.js`: publish after commit, in-process handlers, failing handler logged only, every event written to `domain_event` | `core/bus.js` | DESIGN 6.1 |
| CORE-T-07 | `core/jobs.js`: 60-second tick, job registry, `job_run` with `run_key` so a job runs once per key, catch-up after restart | `core/jobs.js` | DESIGN 6.2, NFR-03 |
| CORE-T-08 | `core/money.js`: integer paise only, `roundHalfUp`, rupee formatting | `core/money.js` | DESIGN 3, Q-51 default |
| CORE-T-09 | `core/calendar.js`: IST dates, `isWorkingDay` (Mon–Fri, holidays not excluded), `workingDays(from, to)`, month bounds, "N working days ago" | `core/calendar.js` | D-16, Q-41 default |
| CORE-T-10 | `core/geo.js`: haversine km, rounding to 0.1 | `core/geo.js` | Q-01 default |
| CORE-T-11 | `core/notify.js`: in-app feed (`notification`), `GET /me/notifications`, mark read; dev OTP to the server log | `core/notify.js` | DESIGN 7 |
| CORE-T-12 | Upload helper: JPEG/PNG only, ≤ 5 MB, stored outside the web root, served through an authorised route | `core/uploads.js` | DESIGN 8 |
| CORE-T-13 | Test harness: fresh database per test file, fake clock, HTTP helper, factories (user, cook, subscription, meal), login helper | `server/test/` | — |
| CORE-T-14 | Web scaffold: one React + Vite build, route areas `/customer`, `/cook`, `/rider`, `/ops`, API client with Bearer token, auth context, money and IST date formatting, PWA plugin for `/rider` | `web/` | DESIGN 1 |
| CORE-T-15 | Seed runner and `seed/settings.js` (every module adds its keys); `npm run seed` builds the dev data set | `server/seed/` | DESIGN 1.1 |

---

## 2. Build Slots

Order follows `MODULES.md` Section 5 (MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12). Some tasks must be built earlier than their module's slot because an earlier module calls them; they are listed in the slot where they are built.

| Slot | Module | Build here | Pulled forward into this slot | Plan |
|---|---|---|---|---|
| 0 | Core | CORE-T-01 – T-15 | — | this file |
| 1 | MOD-01 IAM | IAM-T-01 – T-18, T-20 (T-19 waits for DLV) | — | [plan](MOD-01-identity-accounts/plan.md) |
| 2 | MOD-02 COOK | COOK-T-01 – T-17 | — (uses the `ord.maxCommittedFrom` stub) | [plan](MOD-02-cook-profile-menu/plan.md) |
| 3 | MOD-03 SUB | SUB-T-01 – T-19 | **PRM-T-01** (`trial` table), **ORD-T-01 – T-06** (meal, status machine, capacity, wrappers, snapshots), **FIN-T-01 – T-04** (ledger core, mock gateway, payments, webhook) | [plan](MOD-03-discovery-subscription/plan.md) |
| 4 | MOD-05 CHG | CHG-T-01 – T-15 | — | [plan](MOD-05-subscription-changes/plan.md) |
| 5 | MOD-06 ORD | ORD-T-07 – T-18 | — | [plan](MOD-06-daily-orders-capacity/plan.md) |
| 6 | MOD-13 FIN | FIN-T-05 – T-07, T-09 – T-13, T-15, T-16 | — (FIN-T-08 waits for CMP; FIN-T-14 and FIN-T-17 finish in slot 13) | [plan](MOD-13-payments-payouts-reconciliation/plan.md) |
| 7 | MOD-07 BKP | BKP-T-01 – T-14 | — | [plan](MOD-07-cook-unavailability-backup/plan.md) |
| 8 | MOD-08 DLV | DLV-T-01 – T-21 | IAM-T-19 finished here (rider logout warning) | [plan](MOD-08-delivery-rider/plan.md) |
| 9 | MOD-09 BOX | BOX-T-01 – T-11 | — | [plan](MOD-09-steel-box-tracking/plan.md) |
| 10 | MOD-10 CMP | CMP-T-01 – T-14 | FIN-T-08 (incident money) | [plan](MOD-10-service-failures-compensation/plan.md) |
| 11 | MOD-04 PRM | PRM-T-02 – T-11 | — | [plan](MOD-04-trial-referral/plan.md) |
| 12 | MOD-11 RAT | RAT-T-01 – T-09 | — | [plan](MOD-11-ratings/plan.md) |
| 13 | MOD-12 OPS | OPS-T-01 – T-14 | FIN-T-14 and FIN-T-17 (month-end checks need every money source) | [plan](MOD-12-ops-alerts/plan.md) |

**Early start allowed:** OPS-T-10 (settings API) and OPS-T-12 (Ops app shell) can be built in slot 1 or 2, because every module adds ops screens and settings. Alerts raised before slot 13 are only stored as `domain_event` rows.

### 2.1 Task count

| Module | Tasks | Module | Tasks |
|---|---|---|---|
| Core | 15 | MOD-08 DLV | 21 |
| MOD-01 IAM | 20 | MOD-09 BOX | 11 |
| MOD-02 COOK | 17 | MOD-10 CMP | 14 |
| MOD-03 SUB | 19 | MOD-11 RAT | 9 |
| MOD-04 PRM | 11 | MOD-12 OPS | 14 |
| MOD-05 CHG | 15 | MOD-13 FIN | 17 |
| MOD-06 ORD | 18 | **Total** | **215** |
| MOD-07 BKP | 14 | | |

---

## 3. Migration Order

Migrations run in file-name order at start-up, so a file must sort after every table it references. `meal` is referenced by CHG and by most later modules, and `meal.trial_id` references `trial`, so ORD comes right after PRM and before CHG:

| File | Created in slot | Why this position |
|---|---|---|
| `000_core.sql` | 0 | settings, events, jobs, notifications |
| `001_iam.sql` | 1 | |
| `002_cook.sql` | 2 | |
| `003_sub.sql` | 3 | |
| `004_prm.sql` | 3 | `trial` is referenced by `meal` |
| `005_ord.sql` | 3 | `meal`, `meal_event`, `cook_rank` |
| `006_chg.sql` | 4 | references `meal` |
| `007_bkp.sql` … `012_ops.sql` | 7 – 13 | one per module |
| `013_fin.sql` | 3 | references `subscription_purchase` only |

---

## 4. Temporary Stubs

| Stub | Used by | Added in | Removed by |
|---|---|---|---|
| `ord.maxCommittedFrom()` returns 0 | COOK capacity reduction | COOK-T-09 | ORD-T-05 (slot 3) |
| `ord.rankScore()` returns 0 | SUB search order | SUB-T-05 | ORD-T-12 (slot 5) |
| Rating summary returns "New" | SUB search, cook page | SUB-T-05 | RAT-T-03 (slot 12) |
| Alerts not raised (events only logged) | BKP, DLV, BOX, CMP, FIN, COOK | — | OPS-T-05 (slot 13) |

---

## 5. Test Approach

| Level | Tool | Scope |
|---|---|---|
| Unit and API | `node --test` with CORE-T-13 harness | One `<code>.test.js` per module; one test per AC row in each plan's Section 5, plus the "extra" rows |
| Concurrency | Separate SQLite connections in one test | SUB-AC-06, ORD-AC-03, BKP-AC-02, PRM extra |
| Time | Fake clock | Every cut-off, job and deadline test; never the real clock |
| Offline | Playwright with network switched off | DLV-AC-01 – 03, IAM-AC-05 |
| Money end to end | Seeded month | FIN-AC-06 (R-0 to R-8 to the paisa) |

---

## 6. Done for the Whole Product

- Every module's "Done when" list holds and all AC tests pass.
- No stub from Section 4 remains.
- Every setting from every module shows on OPS-S06.
- Open questions still on interim defaults are listed in `DESIGN.md` Section 9 for client confirmation; none is hard-coded where the design says "setting".
