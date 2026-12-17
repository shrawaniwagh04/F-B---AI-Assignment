# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this folder is

**Dabba** is a home-cook lunch subscription marketplace with four apps: Customer (A1), Cook (A2), Rider (A3) and Ops (A4). Finance works inside the Ops app. This folder holds the requirements, module specs and designs, and the code: `server/` (Express API) and `web/` (React + Vite). Build progress is tracked in [modules/TASKS.md](modules/TASKS.md); slot 0 (core foundation) is built.

## Commands

- `cd server && npm install`, then `npm test` (all tests, `node --test`), `npm run dev` (API on :3000, auto-restart), `npm start`, `npm run seed` / `npm run seed:reset` (dev data in `server/data/dabba.sqlite`), `npm run migrate`.
- One test file: `cd server && node --test test/core/jobs.test.js`.
- `cd web && npm install`, then `npm run dev` (Vite on :5173, proxies `/api` to :3000), `npm run build` (the server then serves `web/dist`), `npm test` (formatting helpers).
- Env: `PORT`, `DABBA_DB`, `DABBA_UPLOAD_DIR`, `DABBA_JOBS=off` (no scheduler).

This folder is its own git repo (branch `main`). Its parent folder `..` is a **different** git repo whose `server/`, `web/` and `specifications/` belong to another project (an Interview Tracking System); that repo ignores this folder through its local `.git/info/exclude`. Do not mix the two, and do not reuse its code or conventions for Dabba unless asked.

## Document hierarchy (read in this order)

1. [requirement.md](requirement.md): the source of truth (Draft **v0.3**). Holds `FR-xx`, `BR-xx` and `NFR-xx` requirements traced to transcript timestamps like `[02:04]`, open questions `Q-xx` (Section 10), conflicts `C-x` (5.1) and the client's decisions `D-01`–`D-22` (Section 13).
2. [modules/MODULES.md](modules/MODULES.md): splits the product into 13 modules (MOD-01 IAM … MOD-13 FIN). Gives dependencies, requirement coverage, spec conventions, new questions Q-36–Q-61 and the security baseline `SEC-B01`–`SEC-B12`.
3. [modules/DESIGN.md](modules/DESIGN.md): shared design for every module: architecture, time and calendar rules, data, API, settings, events and jobs, security essentials, and the **Interim Defaults Register** (Section 9). Read it before any module `design.md`.
4. `modules/MOD-nn-<name>/spec.md`, `design.md`, `plan.md` and `tasks.md` (all 13 written). `tasks.md` is the tick-box checklist made from `plan.md` (same task IDs); change the plan first, then the list. `test-cases.md` (IDs `<CODE>-TC-nn`) lists the test cases written from the spec's ACs, edge cases, rules and security controls; each ends with an AC → TC coverage table. Tests go in the same folder.
5. [modules/PLAN.md](modules/PLAN.md) and [modules/TASKS.md](modules/TASKS.md) (progress tracker and core checklist): shared build plan: core foundation tasks `CORE-T-01`–`CORE-T-15`, build slots (including tasks pulled forward from later modules), migration file order, temporary stubs, test approach.

## Rules for editing these documents

- **A module adds no new requirements.** Each statement traces to an `FR`, `BR`, `NFR` or `D-xx` in `requirement.md`. Anything the client did not decide stays an open question (`Q-xx`). Do not write it as a requirement.
- Labels to keep using: **TBD Q-xx** (not decided); **"Until Q-xx is answered…"** (a safe interim default); **"Derived"** (follows directly from a stated requirement); **Analyst Proposals** (the last section of each spec, for anything the analyst added; never a client requirement).
- New open questions carry on the numbering (the last one is Q-61) and must be added to the table in `MODULES.md` Section 5.2.
- When a v0.3 decision settles something a spec (written against v0.2) still marks TBD, the design follows the decision and records it under **"Spec deltas (v0.3)"**.
- Every interim default for an open question goes in `DESIGN.md` Section 9. If it is cheap to change, make it a **setting** (`<module>.<name>` key), not code.
- ID patterns: `<CODE>-WF-nn` (workflow), `-RL-nn` (rule), `-EC-nn` (edge case), `-AC-nn` (acceptance criterion: the basis for tests), `-SEC-nn` (security control), `-T-nn` (build task in `plan.md`; `CORE-T-nn` in `modules/PLAN.md`). Module codes: IAM, COOK, SUB, PRM, CHG, ORD, BKP, DLV, BOX, CMP, RAT, OPS, FIN.
- Fixed section order. **spec.md:** Purpose, Scope, Traced Requirements, Workflows, Data, Business Rules, Edge Cases, Acceptance Criteria, Open Questions, Dependencies, Security, Analyst Proposals. **design.md:** 1 Summary, 2 Spec deltas (v0.3), 3 Interim defaults, 4 Data model, 5 Logic, 6 API, 7 Events and jobs, 8 Screens, 9 Security, 10 Acceptance criteria → tests, 11 Open items.
- Suggested order for writing and building: MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12.

## Session exports (required at the end of every development session)

Do these steps, in this order, before a development session ends (a session that changed code, specs or tasks):

1. **Update progress first.** Tick the boxes in the module's `tasks.md`, then update the **Done** column, the totals and the **Status** line in [modules/TASKS.md](modules/TASKS.md). Record any deviation from a spec or design in that slot's **Build notes** in `TASKS.md` (or under "Spec deltas" in the module's `design.md`).
2. **Write the session summary** to `chat-exports/<module>-<YYYY-MM-DD>.md`. For `<module>` use the module folder prefix and code, for example `MOD-07-bkp`. For work that is not tied to a module use `core`, `docs` or `tooling`. If a session covers several modules, use the main one and list the others inside. If the file already exists, add `-2`, `-3` and so on; never overwrite an export. The summary has these sections:
   - **Scope**: the modules and task IDs worked on.
   - **Implementation decisions**: each non-obvious choice with its reason and its trace (`FR`/`BR`/`D-xx`/`Q-xx`, interim default, setting key). This is the part that must be preserved.
   - **Files changed**: the main ones.
   - **Tests**: the command you ran and its pass/fail result, quoted faithfully.
   - **Progress**: the before and after counts from `TASKS.md`.
   - **Open items / next steps**.
3. **Export the full transcript:** ask the user to run `/export chat-exports/<same-name>.txt`. Claude cannot run `/export` itself.

The date is the IST date of the session. `chat-exports/` is committed with the repo.

## Agreed design (DESIGN.md), for when code is written

- **Stack:** Node.js + Express REST API, SQLite through `node:sqlite`, one React + Vite web build with route areas `/customer`, `/cook`, `/rider` (a PWA that works offline using IndexedDB) and `/ops`. One server process.
- **Layout:** `server/src/core/` (db, bus, jobs, clock, settings, money, calendar, geo, errors, auth, notify, uploads; payments adapter comes with FIN), `server/src/modules/<code>/` (routes, service, repo, jobs, `<code>.test.js`) registered in `server/src/modules/index.js`, `server/migrations/000_core.sql`, `001_iam.sql…`, `server/seed/` (setting keys in `seed/settings.js`), `server/test/harness.js` (fresh db, fake clock, HTTP helper, factories); `web/src/{shared,customer,cook,rider,ops}`.
- **Modules call each other's service objects, not HTTP.** Routes stay thin. All meal status writes go through ORD. Side effects run through an in-process event bus that publishes after commit (DESIGN.md 6.1). A 60-second scheduler with `job_run` keys stops any job running twice.
- **`meal`** (one lunch, one person, one working day) is the centre of the data model.
- **Money:** integer paise (`_paise`, `…Paise`), never floats. The 10% commission is **added on top** of the cook's price (D-09). Amounts are always calculated on the server.
- **Time:** IST for business rules; store UTC ISO text and `YYYY-MM-DD` IST dates. Always use `core/clock.js` `now()`, never the client's clock. Working days are Monday to Friday, public holidays not excluded. Cut-off is cook start time − 15 min, and a request **at** the cut-off is late.
- **Data:** append-only tables (`ledger_entry`, `meal_change`, `rider_action`, `box_movement`, `meal_event`, `fault_decision`) where triggers block UPDATE and DELETE. Rows made on the phone use UUIDs so a retry does no harm. Any check-then-write runs inside `BEGIN IMMEDIATE`.
- **API:** `/api/v1`, camelCase, Bearer session token, `guard('ROLE')` per route plus ownership checks in services. Error shape `{error:{code,message,details}}` using the shared codes in DESIGN.md Section 4.
- **Security in scope:** essentials only (DESIGN.md Section 8). Encryption at rest, two-factor login, rate limiting and a separate audit store are deliberately left out.
