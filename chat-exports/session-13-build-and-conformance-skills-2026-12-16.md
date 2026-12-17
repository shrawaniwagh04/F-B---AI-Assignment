# Session 13 — Required skills for project

**About:** Listed the skills the project needs and created `build-module` and `spec-conformance-review`.

| | |
|---|---|
| Date (IST) | 2026-12-16 22:17 → 2026-12-16 22:21 (0h 03m) |
| Session ID | `52eedc5c-a1ca-4dc5-89e1-e049cabd9f8f` |
| Git branch | main |
| User messages | 2 |
| Tool calls | 13 (Bash 9, Write 4) |

<details><summary>Files written or edited (4)</summary>

- `.claude/skills/build-module/SKILL.md`
- `.claude/skills/build-module/references/conventions.md`
- `.claude/skills/spec-conformance-review/SKILL.md`
- `.claude/skills/spec-conformance-review/references/checklist.md`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 22:17

which are the skills will be reuqired for this project 
i have already created an reviews skills

🔧 **Bash** — List existing skills and project folders

```bash
cd "/Users/coditas/Desktop/AI Assignment"; ls -R Skills | head -50; ls "Assignment 1" "Assignment 1/modules"; ls ~/.claude/skills 2>/dev/null; ls "Assignment 1/.claude" 2>/dev/null
```

<details><summary>Result</summary>

```
Leave_Tracker_Dummy.xlsx
leave-tracker

Skills/leave-tracker:
SKILL.md
layout.md
Assignment 1:
CLAUDE.md
modules
requirement.md
server

Assignment 1/modules:
DESIGN.md
MOD-01-identity-accounts
MOD-02-cook-profile-menu
MOD-03-discovery-subscription
MOD-04-trial-referral
MOD-05-subscription-changes
MOD-06-daily-orders-capacity
MOD-07-cook-unavailability-backup
MOD-08-delivery-rider
MOD-09-steel-box-tracking
MOD-10-service-failures-compensation
MOD-11-ratings
… (cut; 34 lines in full)
```

</details>

🔧 **Bash** — Check installed skills and server folder

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; ls ~/.claude/skills/* .claude/skills 2>/dev/null; find server -maxdepth 3 | head -30
```

<details><summary>Result</summary>

```
.claude/skills:
code-quality-review
performance-review
ui-review
ux-review

/Users/coditas/.claude/skills/leave-tracker:
SKILL.md
layout.md

/Users/coditas/.claude/skills/synced:
5674f02c-2299-4c51-b234-e79ae26d0fba_b5dde064-0782-472d-925e-609c26559fc1
server
server/migrations
server/seed
server/test
server/node_modules
server/package-lock.json
server/package.json
server/data
server/src
server/migrations/000_core.sql
server/seed/index.js
server/seed/settings.js
server/test/core
… (cut; 42 lines in full)
```

</details>

**🤖 Claude:**

You already have four review skills in [.claude/skills/](.claude/skills/): code-quality, performance, UI and UX. The `server/` folder has also started, with the core migration, seed and test harness. So what's missing now is mostly skills that build code, plus two reviews your current set doesn't cover. Here's what I'd add, most important first.

### Build skills (the biggest gap)

1. **`build-module`**: implements one `MOD-nn` from start to finish.
   - **Before coding:** reads in the order CLAUDE.md sets: requirement.md → MODULES.md → DESIGN.md → the module's spec, design, plan and tasks. Then it checks PLAN.md for which build slot the module is in, what it depends on, and any temporary stubs.
   - **While coding:** works through the tasks in `tasks.md` one at a time and ticks each box. It puts files in the planned layout (`server/src/modules/<code>/` with routes, service, repo, jobs and `<code>.test.js`, plus the numbered migration) and updates the progress tracker in [modules/TASKS.md](modules/TASKS.md).
   - **Rules to keep in a reference file:**
     - Money is integer paise, and the 10% commission is added on top.
     - Time always comes from `clock.now()` and uses IST rules. A request at exactly the cut-off counts as late.
     - Append-only tables get triggers that block UPDATE and DELETE.
     - Rows made on the phone use UUIDs.
     - Any check-then-write runs inside `BEGIN IMMEDIATE`.
     - Every meal status change goes through ORD.
     - Events publish only after the commit.
     - Each route has `guard('ROLE')`, and services also check ownership.
     - Errors use the `{error:{code,message,details}}` shape.

   This is the skill you'll use most, and these rules are the easiest to forget across 13 modules.

2. **`write-tests-from-cases`**: turns `test-cases.md` (`<CODE>-TC-nn`) into tests using the existing `server/test/harness.js`. It names each test after its TC ID, uses a fake clock for time-based cases, and checks that every AC → TC row in the coverage table has a test.

3. **`build-screen`** (once frontend work starts): builds screens in `web/src/{customer,cook,rider,ops}` from section 8 of a design.md. It needs a separate section for the rider app, which works offline: IndexedDB queue, UUID retries, syncing when back online.

### Review skills that are still missing

4. **`spec-conformance-review`**: checks that the code does what the spec says. It compares the code to the module's RL rules, EC edge cases and AC acceptance criteria, and checks that each Interim Default is read from a setting rather than hardcoded. Your current four reviews look at quality, speed and UI, but none checks the code against the spec.

5. **`security-review` (Dabba)**: checks the code against `SEC-B01`–`SEC-B12` and each module's `-SEC-nn` controls, kept to the essentials in DESIGN.md Section 8. Specifically: the role guard on every route, ownership checks, amounts calculated only on the server, and no trusting the client's clock. The built-in `/security-review` is generic and doesn't know these controls.

### Document skill (only if you keep editing the specs)

6. **`update-spec-docs`**: applies the editing rules in CLAUDE.md:
   - New questions continue from Q-62 and are added to the table in MODULES.md Section 5.2.
   - Interim defaults go in DESIGN.md Section 9 as `<module>.<name>` settings.
   - v0.3 decisions are recorded under "Spec deltas (v0.3)".
   - The fixed section order and labels stay as they are.
   - Nothing becomes a requirement unless it traces to an FR, BR, NFR or D-xx.

### Not needed

- **Separate API or migration skills:** these are better as reference files inside `build-module`.
- **Deploy or CI skills:** the design has one server process and no pipeline yet.

My suggestion is to make `build-module` and `spec-conformance-review` first; together they cover building each module and checking it against its spec. I can write them with the skill-creator skill, using your existing review skills as the template for structure and tone.

Want me to create the `build-module` and `spec-conformance-review` skills in `.claude/skills/`?

---

### 👤 User · 22:18

yes create build-module and spec-conformance-review

🔧 **Bash** — Read existing review skill as template

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; ls -R .claude/skills; cat .claude/skills/code-quality-review/SKILL.md
```

🔧 **Bash** — Inspect server code and doc structure

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; find server/src server/test server/migrations server/seed -type f; cat server/package.json; ls modules/MOD-06-daily-orders-capacity; grep -n "^#" modules/DESIGN.md modules/PLAN.md | head -80
```

<details><summary>Result</summary>

```
code-quality-review
performance-review
ui-review
ux-review

.claude/skills/code-quality-review:
SKILL.md
references

.claude/skills/code-quality-review/references:
checklist.md

.claude/skills/performance-review:
SKILL.md
references

.claude/skills/performance-review/references:
checklist.md

.claude/skills/ui-review:
SKILL.md
references

.claude/skills/ui-review/references:
checklist.md
… (cut; 121 lines in full)
```

</details>

<details><summary>Result</summary>

```
server/test/harness.js
server/seed/index.js
server/seed/settings.js
server/src/server.js
server/src/bootstrap.js
server/src/config.js
server/src/migrate.js
server/src/app.js
server/migrations/000_core.sql
server/test/core/time.test.js
server/test/core/http.test.js
server/test/core/money-geo.test.js
server/test/core/jobs.test.js
server/test/core/db-bus-settings.test.js
server/src/core/clock.js
server/src/core/money.js
server/src/core/notify.js
server/src/core/db.js
server/src/core/auth.js
server/src/core/geo.js
server/src/core/uploads.js
server/src/core/errors.js
server/src/core/bus.js
server/src/core/jobs.js
server/src/core/calendar.js
… (cut; 78 lines in full)
```

</details>

🔧 **Bash** — Read shared design and build plan

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; sed -n 1,236p modules/DESIGN.md; sed -n 1,140p modules/PLAN.md
```

🔧 **Bash** — Read tracker, module registry, test harness

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; head -60 modules/TASKS.md; echo ----; cat server/src/modules/index.js server/src/app.js; echo ----; sed -n 1,80p server/test/harness.js; ls server/test/core; head -40 server/test/core/http.test.js
```

🔧 **Bash** — Sample one module's plan, tasks, tests, headings

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; d=modules/MOD-05-subscription-changes; ls $d; head -60 $d/plan.md; echo ----; head -30 $d/tasks.md; echo ----; head -40 $d/test-cases.md; tail -25 $d/test-cases.md; echo ----; grep -n "^#" $d/spec.md $d/design.md
```

<details><summary>Result</summary>

````
# Dabba — Shared Design Conventions

| Field | Value |
|---|---|
| Document | Shared design for all modules |
| Parent | [`MODULES.md`](MODULES.md), [`../requirement.md`](../requirement.md) **v0.3** |
| Date | 2026-12-16 |
| Status | Draft. Interim defaults in Section 9 need client confirmation |

Each module's `design.md` covers that module's data model, APIs, logic and screens. This file holds what they all share. Read it first.

**Design inputs (agreed 2026-12-16):**

1. **Stack:** Node.js + Express REST API, SQLite (`node:sqlite`), React + Vite web apps.
2. **Requirements baseline:** `requirement.md` **v0.3**. The specs were written against v0.2. Where a spec still says "TBD" but a decision (D-08 to D-22) settles it, the design follows the decision, and each module's design lists these changes under "Spec deltas".
3. **Open questions:** each one still open gets an **interim default**. Where the default is cheap to change, it is a **setting**, not code. All defaults are listed in Section 9.
4. **Security:** essentials only (Section 8). Encryption at rest, two-factor login, rate limiting and a separate audit-log store are out of this design.

---

## 1. Architecture

```
┌──────────────────────── web/ (one React + Vite build) ─────────────────────────┐
│  /customer/*  A1     /cook/*  A2     /rider/*  A3 (PWA, offline)     /ops/*  A4│
… (cut; 362 lines in full)
````

</details>

<details><summary>Result</summary>

```
# Dabba — Task Tracker (all modules)

| Field | Value |
|---|---|
| Parent | [`PLAN.md`](PLAN.md) (build slots, migration order, stubs, test approach) |
| Baseline | `requirement.md` v0.3 |
| Status | Not started |

Each module keeps its own checklist in `tasks.md` next to its `plan.md`. This file holds the core foundation checklist and the progress table. Update the **Done** column when a module's checklist changes.

## 1. Progress

| Slot | Module | Task list | Tasks | Tests | Done |
|---|---|---|---|---|---|
| 0 | Core | [Section 2](#2-core-foundation-core-t) | 15 | — | 0 / 15 |
| 1 | MOD-01 IAM | [tasks](MOD-01-identity-accounts/tasks.md) | 20 | 5 | 0 / 20 |
| 2 | MOD-02 COOK | [tasks](MOD-02-cook-profile-menu/tasks.md) | 17 | 8 | 0 / 17 |
| 3 | MOD-03 SUB | [tasks](MOD-03-discovery-subscription/tasks.md) | 19 | 11 | 0 / 19 |
| 4 | MOD-05 CHG | [tasks](MOD-05-subscription-changes/tasks.md) | 15 | 10 | 0 / 15 |
| 5 | MOD-06 ORD | [tasks](MOD-06-daily-orders-capacity/tasks.md) | 18 | 9 | 0 / 18 |
| 6 | MOD-13 FIN | [tasks](MOD-13-payments-payouts-reconciliation/tasks.md) | 17 | 10 | 0 / 17 |
| 7 | MOD-07 BKP | [tasks](MOD-07-cook-unavailability-backup/tasks.md) | 14 | 9 | 0 / 14 |
| 8 | MOD-08 DLV | [tasks](MOD-08-delivery-rider/tasks.md) | 21 | 10 | 0 / 21 |
| 9 | MOD-09 BOX | [tasks](MOD-09-steel-box-tracking/tasks.md) | 11 | 6 | 0 / 11 |
| 10 | MOD-10 CMP | [tasks](MOD-10-service-failures-compensation/tasks.md) | 14 | 9 | 0 / 14 |
… (cut; 241 lines in full)
```

</details>

<details><summary>Result</summary>

```
design.md
plan.md
spec.md
tasks.md
test-cases.md
# MOD-05 CHG — Subscription Changes & Cut-off: Build Plan

| Field | Value |
|---|---|
| Module | MOD-05 · Code `CHG` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Skip a day, pause a range, resume, change the address for one day, undo, and cancel late with a charge. Every change checks the meal's server-side cut-off (cook start − 15 min, D-10), goes through ORD for the status write, and is logged in the insert-only `meal_change` table, accepted or refused. Also owns `chg.billable(meal)`, the one rule FIN uses to decide what is charged.

Follows v0.3: one cut-off for all change types (D-02, D-10); a request **at** the cut-off is late; late-cancelled meals are not delivered and the cook is paid in full (D-11); late or wrong delivered meals are billable then refunded (D-20).

## 2. Prerequisites

| Needs | Why |
… (cut; 203 lines in full)
```

</details>

🔧 **Bash** — List core exports and seed settings format

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server"; grep -n "^export" src/core/*.js test/harness.js; head -30 seed/settings.js; grep -n "factories\|define" test/harness.js | head; sed -n 1,30p migrations/000_core.sql
```

<details><summary>Result</summary>

```
src/core/auth.js:12:export const ROLES = Object.freeze(['SUBSCRIBER', 'COOK', 'RIDER', 'OPS', 'FINANCE']);
src/core/auth.js:17:export function setSessionResolver(fn) {
src/core/auth.js:21:export function bearerToken(req) {
src/core/auth.js:28:export function auth() {
src/core/auth.js:40:export function guard(...roles) {
src/core/bus.js:17:export function on(type, fn, name = fn.name || 'anonymous') {
src/core/bus.js:29:export function publish(type, payload = {}, conn = db()) {
src/core/bus.js:57:export async function drain() {
src/core/bus.js:62:export function reset() {
src/core/bus.js:68:export function setErrorLogger(fn) {
src/core/bus.js:72:export const bus = { on, publish, drain, reset, setErrorLogger };
src/core/bus.js:73:export default bus;
src/core/calendar.js:11:export const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
src/core/calendar.js:26:export function today() {
src/core/calendar.js:31:export function isDate(date) {
src/core/calendar.js:41:export function dayOfWeek(date) {
src/core/calendar.js:46:export function weekdayName(date) {
src/core/calendar.js:51:export function isWorkingDay(date) {
src/core/calendar.js:57:export function addDays(date, n) {
src/core/calendar.js:64:export function daysBetween(a, b) {
src/core/calendar.js:69:export function workingDays(from, to) {
src/core/calendar.js:77:export function countWorkingDays(from, to) {
src/core/calendar.js:90:export function addWorkingDays(date, n) {
src/core/calendar.js:102:export function workingDaysAgo(date, n) {
src/core/calendar.js:107:export function nextWorkingDay(date) {
… (cut; 183 lines in full)
```

</details>

🔧 **Bash** — Read tx, append-only, errors, guard, factories

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server"; sed -n 40,115p src/core/db.js; sed -n 1,50p src/core/errors.js; sed -n 25,50p src/core/auth.js; sed -n 110,140p test/harness.js; grep -n "append-only" src/core/db.js | head
```

<details><summary>Result</summary>

```
export function closeDb() {
  if (current?.isOpen) current.close();
  current = null;
}

// ---------------------------------------------------------------------------
// Transactions

const commitHooks = new WeakMap(); // connection -> [fn] to run after the outermost commit

/**
 * Run code after the current transaction commits, or now if none is open.
 * Dropped if the transaction rolls back. Used by core/bus.js.
 */
export function afterCommit(fn, conn = db()) {
  if (!conn.isTransaction) return void fn();
  let list = commitHooks.get(conn);
  if (!list) commitHooks.set(conn, (list = []));
  list.push(fn);
}

function runImmediate(fn, conn) {
  // Nested call: join the outer transaction.
  if (conn.isTransaction) return guardSync(fn(conn));
  conn.exec('BEGIN IMMEDIATE');
… (cut; 174 lines in full)
```

</details>

**🤖 Claude:**

Now I have the real core APIs. Writing the `build-module` skill.

🔧 **Write** `.claude/skills/build-module/SKILL.md` (99 lines)

🔧 **Write** `.claude/skills/build-module/references/conventions.md` (89 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/build-module/SKILL.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/build-module/references/conventions.md (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Now the `spec-conformance-review` skill, matching the format of your existing review skills.

🔧 **Write** `.claude/skills/spec-conformance-review/SKILL.md` (119 lines)

🔧 **Write** `.claude/skills/spec-conformance-review/references/checklist.md` (81 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/spec-conformance-review/SKILL.md (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/.claude/skills/spec-conformance-review/references/checklist.md (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

I've created both skills in [.claude/skills/](.claude/skills/). Neither has been run on a real module yet, so the first build will be their first proper test. `build-module` already shows in your skills list; `spec-conformance-review` didn't appear in this session, so it may need a new session before you can call it.

### `build-module`
- [SKILL.md](.claude/skills/build-module/SKILL.md) covers the whole build of one module:
  - **Before coding:** works out the slot from [PLAN.md](modules/PLAN.md), including tasks pulled forward from later modules, tasks that must wait, and temporary stubs. It checks the modules it depends on are already built, then reads the documents in the order CLAUDE.md sets.
  - **While coding:** works through the tasks in order. Every piece of behaviour has to trace to a document line; anything the documents don't settle is marked `TBD Q-xx` and reported rather than made up. Open-question values become settings.
  - **Tests:** writes one test per `<CODE>-TC-nn` using your harness, runs `npm test` after each task, and only then ticks the box in `tasks.md`.
  - **At the end:** updates the progress table in [TASKS.md](modules/TASKS.md) and gives a short build report.
- [references/conventions.md](.claude/skills/build-module/references/conventions.md) is built from your actual core code: `tx.immediate` (no `await` inside it), `fail()`/`AppError`, `guard()`, `settings.get()`, `bus.publish` after commit, the `-- @append-only` migration marker, `calendar.cutoffAt` and the harness API. It also lists the "never do" items, such as `new Date()`, floats for money, or updating meal status outside ORD.

### `spec-conformance-review`
- [SKILL.md](.claude/skills/spec-conformance-review/SKILL.md) works the same way as your other review skills:
  - **Checks:** lists every WF, RL, EC, AC and SEC item, plus the v0.3 spec deltas, interim defaults, API, events and jobs from the design. It finds the code for each one and marks it Met, Met untested, Partial, Deviates, Missing or N/A.
  - **Also catches:** code that enforces something no document asks for, and boxes ticked in `tasks.md` whose code or tests aren't actually done.
  - **Report:** runs `npm test`, then gives a traceability matrix and findings that pair each document line with a code line, using the same severity scale as your other review skills.
- [references/checklist.md](.claude/skills/spec-conformance-review/references/checklist.md) has 11 checks that apply to every module: time and cut-off (including the "at the cut-off is late" boundary), money and commission, only ORD writing meal status, transactions, append-only tables, role and ownership checks, idempotency, settings, API contract, events and jobs, and traceability.

One thing to fix before you start: the core code in `server/src/core/` is written and tested, but every `CORE-T-01`–`T-15` box in [TASKS.md](modules/TASKS.md) is still unticked. The build skill will mention this but won't tick them for you.

To use them, say "build MOD-01", then "spec conformance review MOD-01".
