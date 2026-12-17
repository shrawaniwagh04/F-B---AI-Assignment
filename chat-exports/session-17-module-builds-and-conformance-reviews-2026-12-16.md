# Session 17 — /build-module mod-1 Dabba module

**About:** Long build session: MOD-01 IAM and the following modules with `/build-module`, spec-conformance reviews of MOD-01 and MOD-02, two context compactions; it ended when a request to export the sessions was refused.

| | |
|---|---|
| Date (IST) | 2026-12-16 22:29 → 2026-12-16 23:55 (1h 26m) |
| Session ID | `92af73c4-e453-4526-9391-ea4d3fb7ae2b` |
| Git branch | main |
| User messages | 6 |
| Tool calls | 268 (Bash 206, Write 46, Edit 14, AskUserQuestion 1, Read 1) |

<details><summary>Files written or edited (54)</summary>

- `server/migrations/001_iam.sql`
- `server/migrations/002_cook.sql`
- `server/seed/cook.js`
- `server/seed/iam.js`
- `server/seed/index.js`
- `server/seed/settings.js`
- `server/src/core/auth.js`
- `server/src/core/errors.js`
- `server/src/core/phone.js`
- `server/src/core/settings.js`
- `server/src/modules/bkp/bkp.test.js`
- `server/src/modules/bkp/engine.js`
- `server/src/modules/bkp/service.js`
- `server/src/modules/chg/chg.test.js`
- `server/src/modules/cook/cook.test.js`
- `server/src/modules/cook/index.js`
- `server/src/modules/cook/jobs.js`
- `server/src/modules/cook/repo.js`
- `server/src/modules/cook/routes.js`
- `server/src/modules/cook/service.js`
- `server/src/modules/fin/fin.test.js`
- `server/src/modules/fin/ledger.js`
- `server/src/modules/iam/iam.test.js`
- `server/src/modules/iam/index.js`
- `server/src/modules/iam/otp.js`
- `server/src/modules/iam/repo.js`
- `server/src/modules/iam/roles.js`
- `server/src/modules/iam/routes.js`
- `server/src/modules/iam/service.js`
- `server/src/modules/iam/session.js`
- `server/src/modules/index.js`
- `server/src/modules/ord/ord.test.js`
- `server/src/modules/ord/stub.js`
- `server/src/modules/rat/stub.js`
- `server/src/modules/sub/sub.test.js`
- `server/test/harness.js`
- `web/src/cook/CapacityPage.jsx`
- `web/src/cook/MapPin.jsx`
- `web/src/cook/MenuPage.jsx`
- `web/src/cook/PricePage.jsx`
- `web/src/cook/ProfilePage.jsx`
- `web/src/cook/SetupChecklist.jsx`
- `web/src/cook/routes.jsx`
- `web/src/cook/useCookProfile.js`
- `web/src/cook/week.js`
- `web/src/ops/cooks/CooksList.jsx`
- `web/src/ops/routes.jsx`
- `web/src/ops/users/AddUser.jsx`
- `web/src/ops/users/UserDetail.jsx`
- `web/src/ops/users/UsersList.jsx`
- `web/src/shared/LoginPage.jsx`
- `web/src/shared/auth/AuthFlow.jsx`
- `web/src/shared/auth/apps.js`
- `web/src/shared/auth/device.js`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 22:29

`/build-module mod-1`

_(skill instructions loaded)_

**🤖 Claude:**

Starting with scope: reading TASKS.md, PLAN.md and the MOD-01 folder.

🔧 **Bash** — Read progress tracker and list code layout

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && cat modules/TASKS.md && ls modules/MOD-01* && ls -R server/src server/migrations server/seed server/test web/src | head -100
```

<details><summary>Result</summary>

```
# Dabba — Task Tracker (all modules)

| Field | Value |
|---|---|
| Parent | [`PLAN.md`](PLAN.md) (build slots, migration order, stubs, test approach) |
| Baseline | `requirement.md` v0.3 |
| Status | Slot 0 (Core) done; slot 1 next |

Each module keeps its own checklist in `tasks.md` next to its `plan.md`. This file holds the core foundation checklist and the progress table. Update the **Done** column when a module's checklist changes.

## 1. Progress

| Slot | Module | Task list | Tasks | Tests | Done |
|---|---|---|---|---|---|
| 0 | Core | [Section 2](#2-core-foundation-core-t) | 15 | — | 15 / 15 |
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
… (cut; 149 lines in full)
```

</details>

🔧 **Bash** — Read PLAN.md slots, stubs and test approach

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && sed -n '/## 2/,/## 3/p' modules/PLAN.md | head -80; sed -n '/## 4/,/## 6/p' modules/PLAN.md
```

🔧 **Bash** — Read MOD-01 spec

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-01-identity-accounts" && cat spec.md
```

🔧 **Bash** — Read MOD-01 design

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-01-identity-accounts" && cat design.md
```

🔧 **Bash** — Read MOD-01 plan and tasks

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-01-identity-accounts" && cat plan.md tasks.md
```

🔧 **Bash** — Read MOD-01 test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-01-identity-accounts" && cat test-cases.md
```

🔧 **Bash** — Read build conventions reference

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && cat .claude/skills/build-module/references/conventions.md
```

🔧 **Bash** — Read server scaffold files

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat package.json src/app.js src/bootstrap.js src/config.js src/server.js src/migrate.js src/modules/index.js
```

🔧 **Bash** — Read core auth, db, errors, settings

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat src/core/auth.js src/core/db.js src/core/errors.js src/core/settings.js
```

🔧 **Bash** — Read core bus, jobs, clock, notify, uploads

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat src/core/bus.js src/core/jobs.js src/core/clock.js src/core/notify.js src/core/uploads.js | head -400
```

🔧 **Bash** — Read harness, seed, core migration, sample test

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat test/harness.js seed/index.js seed/settings.js migrations/000_core.sql; sed -n 1,60p test/core/http.test.js
```

<details><summary>Result</summary>

```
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

… (cut; 63 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-01 IAM — Identity & Accounts: Specification

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer, A2 Cook, A3 Rider, A4 Operations |
| Status | Draft |

## 1. Purpose

Give every person who uses Dabba an account with one role, and let each role into its own app only. This module also supplies the identity that MOD-04 uses to allow one free trial per person.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Accounts for the five roles in `requirement.md` Section 3 | Cook onboarding, verification, hygiene checks (Section 8: not discussed) |
| Login and logout | Rider employment model (Section 8) |
| Role-based access to the four apps | Security design (NFRs not discussed, Section 7) |
| Deactivating an account | |

## 3. Traced Requirements

| Ref | What it means for this module |
… (cut; 140 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-01 IAM — Identity & Accounts: Design

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Accounts with exactly one role, phone + OTP login, server sessions, role-gated route areas, deactivation that ends sessions but keeps records. Also stores the identity keys MOD-04 uses for "one trial per person".

## 2. Spec Deltas (v0.3)

None of D-08 to D-22 changes this module. The spec's open questions are covered by interim defaults (Section 3).

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-36 | Phone number + 6-digit OTP. OTP valid 5 minutes, single use, 5 wrong tries ends it. Dev: OTP printed to the server log; an SMS sender plugs into `core/notify.js` later |
| Q-37 | `OPS` users create `COOK`, `RIDER`, `OPS` and `FINANCE` accounts and can deactivate any account. First ops user from the seed script |
| Q-38 | One role per account. The same phone number cannot hold two accounts |
… (cut; 183 lines in full)
```

</details>

<details><summary>Result</summary>

````
# Dabba build conventions

The concrete rules and core API every module uses. The source of truth is `modules/DESIGN.md` and the code in `server/src/core/`; if this file and the code disagree, the code wins — re-read it and tell the user this file is out of date.

## Layout

```
server/
  migrations/NNN_<code>.sql        one per module, order in PLAN.md Section 3
                                   (000 core, 001 iam, 002 cook, 003 sub, 004 prm, 005 ord,
                                    006 chg, 007 bkp … 012 ops, 013 fin)
  seed/settings.js                 every setting key (add yours to SETTINGS)
  seed/index.js                    dev data
  src/modules/<code>/
    index.js                       module object (below)
    routes.js                      thin: auth, guard, validate, call service, res.json
    service.js                     rules, transactions, events; exported service object
    repo.js                        SQL only; no rules
    jobs.js                        scheduler jobs, if any
    <code>.test.js                 tests from test-cases.md
  src/modules/index.js             add the module to `modules` in build order
web/src/{shared,customer,cook,rider,ops}
```

Module object (see the comment in `src/modules/index.js`):
… (cut; 89 lines in full)
````

</details>

<details><summary>Result</summary>

```
// core/auth.js: request authentication and role guard (DESIGN.md Sections 4 and 8).
//
// auth() reads "Authorization: Bearer <token>" and asks the session resolver for the
// user. The resolver is supplied by MOD-01 IAM (IAM-T-06: hash the token, load the live
// session and active user). Until IAM installs one, every request is refused with 401.
// Tests may install their own resolver (see test/harness.js).
//
// guard(...roles) refuses with 403 FORBIDDEN unless req.user.role is listed (IAM-RL-01).

import { AppError } from './errors.js';

export const ROLES = Object.freeze(['SUBSCRIBER', 'COOK', 'RIDER', 'OPS', 'FINANCE']);

/** resolver(token, req) → { id, role, app } | null. May not be async (node:sqlite is sync). */
let resolver = () => null;

export function setSessionResolver(fn) {
  resolver = fn ?? (() => null);
}

export function bearerToken(req) {
  const header = req.get?.('authorization') ?? req.headers?.authorization ?? '';
  const m = /^Bearer\s+(\S+)$/i.exec(header);
  return m ? m[1] : null;
}
… (cut; 542 lines in full)
```

</details>

<details><summary>Result</summary>

```
{
  "name": "dabba-server",
  "version": "0.1.0",
  "private": true,
  "description": "Dabba home-cook lunch subscription marketplace: REST API",
  "type": "module",
  "main": "src/server.js",
  "engines": {
    "node": ">=22.5"
  },
  "scripts": {
    "start": "node src/server.js",
    "dev": "node --watch src/server.js",
    "migrate": "node src/migrate.js",
    "seed": "node seed/index.js",
    "seed:reset": "node seed/index.js --reset",
    "test": "node --test --test-reporter=spec \"test/**/*.test.js\" \"src/**/*.test.js\""
  },
  "dependencies": {
    "express": "^5.3.0",
    "multer": "^2.5.0"
  }
}
// Express app: JSON API under /api/v1 and, when built, the web app (DESIGN.md Section 1).

… (cut; 154 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-01 IAM — Identity & Accounts: Test Cases

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Sources | [`spec.md`](spec.md) Sections 5, 7, 8, 11 · [`design.md`](design.md) Sections 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/iam/iam.test.js`; web test for IAM-TC-10 |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

- **ID:** `IAM-TC-nn`. **Traces** names the AC, rule, edge case, security control or interim default the case checks. A case adds no new requirement.
- **Type:** `API` (HTTP through the app), `Unit` (service or helper), `Web` (browser test), `Conc` (two SQLite connections).
- **Priority:** P1 = acceptance criterion; P2 = rule, edge case or security control; P3 = interim default (changes if the client answers the Q).
- Cases marked **Until Q-xx** test the interim default in `DESIGN.md` Section 9, not a client requirement.
- All times use the fake clock. Paths are under `/api/v1`.

## 2. Test Data

| Name | Setup |
|---|---|
| `ops1` | Seeded `OPS` user, phone `+919800000001` |
| `sub1` | `SUBSCRIBER`, phone `+919800000010`, device `dev-A` |
| `cook1`, `rider1`, `fin1` | One user of each role, created by `ops1` |
… (cut; 90 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-01 IAM — Identity & Accounts: Build Plan

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) (core foundation `CORE-T-nn`, build order) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Phone + OTP sign-up and login, one role per account, server sessions, `auth()` and `guard()` middleware used by every other module, staff account creation and deactivation by ops. Also stores the identity keys MOD-04 uses for "one trial per person".

This plan adds no requirements. Each task traces to the spec (`IAM-WF`, `-RL`, `-AC`, `-SEC`) or the design.

## 2. Prerequisites

| Needs | Why |
|---|---|
| CORE-T-01 to CORE-T-07, CORE-T-13 | Server scaffold, db and migrations, clock, settings, errors, bus, scheduler, test harness |
| CORE-T-11 | `core/notify.js` (OTP "sent" to the server log in dev) |
| CORE-T-14 | Web scaffold with route areas and auth context |

… (cut; 147 lines in full)
```

</details>

<details><summary>Result</summary>

```
// core/bus.js: in-process publish/subscribe (DESIGN.md Section 6.1).
//
// - publish() writes the event to domain_event at once, inside the caller's
//   transaction if one is open, so the record and the change commit or roll back together.
// - Handlers run only after that transaction commits (or at once if there is none).
//   On rollback the event is dropped.
// - A failing handler is logged and does not undo the publisher's work or stop other handlers.

import { db, afterCommit } from './db.js';
import { nowIso } from './clock.js';

const handlers = new Map(); // type -> [{ name, fn }]
const pending = new Set(); // promises of async handlers still running
let logError = (msg, err) => console.error(msg, err);

/** Subscribe. `type` may be "*" for every event. Returns an unsubscribe function. */
export function on(type, fn, name = fn.name || 'anonymous') {
  if (!handlers.has(type)) handlers.set(type, []);
  const entry = { name, fn };
  handlers.get(type).push(entry);
  return () => {
    const list = handlers.get(type) ?? [];
    const i = list.indexOf(entry);
    if (i >= 0) list.splice(i, 1);
  };
… (cut; 400 lines in full)
```

</details>

<details><summary>Result</summary>

```
// Test harness (CORE-T-13). `node --test` runs each test file in its own process, so each
// file gets a fresh database by calling setupTest() once.
//
//   import { setupTest, startHttp, factories } from '../harness.js';
//   const t = setupTest();                    // fresh :memory: db, migrations, fake clock, settings
//   t.clock.set('2026-12-14 08:44');          // IST local time, or ISO UTC
//   const http = await startHttp();           // real HTTP server on a random port
//   const res = await http.get('/api/v1/me/notifications', { token });
//
// Factories: modules register builders in their slot (IAM: user; COOK: cook; SUB:
// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
//
// Login: until IAM-T-06 installs the real session resolver, useTestAuth() maps tokens to
// users so core routes can be tested. IAM's tests log in through POST /auth/login instead.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { bootstrap } from '../src/bootstrap.js';
import { createApp } from '../src/app.js';
import { closeDb } from '../src/core/db.js';
import { useFakeClock } from '../src/core/clock.js';
import { setSessionResolver } from '../src/core/auth.js';
import { setUploadDir, resetAccessRules } from '../src/core/uploads.js';
… (cut; 320 lines in full)
```

</details>

🔧 **Bash** — Read notify module and DESIGN.md outline

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat src/core/notify.js; grep -n "^export" src/core/uploads.js src/core/clock.js; ls ../modules; grep -n "^## \|^### " ../modules/DESIGN.md
```

<details><summary>Result</summary>

```
// core/notify.js: in-app notification feed (DESIGN.md Section 7) and dev OTP delivery.
//
// The delivery channel (push, SMS, WhatsApp) is not decided (requirement.md Section 8);
// this is the single place a channel can be added later without changing modules.

import { Router } from 'express';
import { db } from './db.js';
import { nowIso } from './clock.js';
import { auth } from './auth.js';
import { AppError, validate } from './errors.js';

let otpSender = (phone, code) => console.log(`[DEV OTP] ${phone}: ${code}`);

/** Send a one-time code. Development: printed to the server log (Q-36 default). */
export function sendOtp(phone, code) {
  otpSender(phone, code);
}

/** Replace the OTP sender (an SMS provider later; tests capture codes). */
export function setOtpSender(fn) {
  otpSender = fn;
}

function toDto(r) {
  return {
… (cut; 169 lines in full)
```

</details>

🔧 **Bash** — Read DESIGN.md API, security, defaults sections

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && sed -n 129,166p modules/DESIGN.md; sed -n 221,260p modules/DESIGN.md; grep -n "IAM\|Q-36\|Q-37\|Q-38" modules/DESIGN.md | sed -n 1,40p; grep -n "user.created\|IAM\b\|iam\." modules/MOD-02-cook-profile-menu/design.md | head
```

<details><summary>Result</summary>

````
## 4. API Conventions

| Topic | Rule |
|---|---|
| Base path | `/api/v1` |
| Format | JSON in and out. Field names `camelCase`. Money fields end in `Paise`. |
| Auth | `Authorization: Bearer <sessionToken>` (MOD-01). All routes except `POST /auth/*` need it. |
| Role guard | Each route declares its roles: `guard('COOK')`. Ownership is checked in the service (for example, a cook may read only meals where `cook_id = me`). |
| Errors | `{ "error": { "code": "CAPACITY_FULL", "message": "…", "details": { … } } }` with HTTP 400 (validation), 401, 403, 404, 409 (rule conflict: capacity, cut-off, duplicate), 422 (business refusal). |
| Idempotency | Payment, refund, payout and every rider action carry an `idempotencyKey` (or phone-made `id`). A repeat returns the first result. |
| Lists | `?limit=50&cursor=<id>`; response `{ items, nextCursor }` |
| Time in responses | ISO UTC plus, for display, `…Local` fields in IST where useful |

Common error codes used across modules: `VALIDATION`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CAPACITY_FULL`, `AFTER_CUTOFF`, `NOT_WORKING_DAY`, `TRIAL_NOT_ELIGIBLE`, `DIET_MISMATCH`, `INVALID_STATE`, `DUPLICATE`.

---

## 5. Settings

One table, read through `core/settings.js` (cached, refreshed on change). Ops can edit settings in the Ops app (MOD-12 screen `OPS-S06`). Each change writes the old and new value to `setting_history`.

```sql
CREATE TABLE setting (
  key         TEXT PRIMARY KEY,
  value_json  TEXT NOT NULL,
… (cut; 87 lines in full)
````

</details>

**🤖 Claude:**

Now the web scaffold that the screens build on.

🔧 **Bash** — Read web scaffold files

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && cat package.json src/App.jsx src/shared/api.js src/shared/auth.jsx src/shared/LoginPage.jsx src/shared/roles.js src/shared/RequireArea.jsx src/shared/AreaLayout.jsx src/ops/routes.jsx src/customer/routes.jsx
```

<details><summary>Result</summary>

```
{
  "name": "dabba-web",
  "version": "0.1.0",
  "private": true,
  "description": "Dabba web apps: /customer, /cook, /rider (PWA), /ops",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "node --test \"src/**/*.test.js\""
  },
  "dependencies": {
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-router-dom": "^7.18.7"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^5.2.0",
    "vite": "^7.3.8",
    "vite-plugin-pwa": "^1.3.0"
  }
}
// One build, four route areas (DESIGN.md Section 1). After login a user goes to their role's area.
import { Navigate, Route, Routes } from 'react-router-dom';
… (cut; 319 lines in full)
```

</details>

🔧 **Bash** — Find other modules' use of IAM events and service

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && grep -rn "user\.deactivated\|user\.created\|identity_key\|iam\.\w*(" --include=design.md . | grep -v "^./MOD-01" | head -30
```

<details><summary>Result</summary>

```
MOD-04-trial-referral/design.md:85:3. For each of the user's `identity_key` rows whose kind is in `prm.trialKeys`: if a `trial_identity` row has the same kind and hash → `TRIAL_USED_BY_SAME_PERSON` (PRM-AC-03, PRM-EC-01). Insert `trial_refusal`.
MOD-02-cook-profile-menu/design.md:163:| `user.created` (listen) | Role COOK → insert empty `cook_profile` with `joined_at = now` |
MOD-07-cook-unavailability-backup/design.md:120:- `user.deactivated` for a cook → create `DEACTIVATED` unavailability rows for every future working day with meals and run 5.2 (IAM-EC-03).
MOD-07-cook-unavailability-backup/design.md:146:| Listen | `user.deactivated`, `subscription.activated` |
MOD-01-identity-accounts/design.md:73:CREATE TABLE identity_key (                    -- used by MOD-04 trial check
MOD-01-identity-accounts/design.md:81:CREATE INDEX identity_key_lookup ON identity_key(kind, value_hash);
MOD-01-identity-accounts/design.md:84:The `trialIdentityKey` field in the spec becomes the `identity_key` table, because a person can have several keys (phone, devices, payment token).
MOD-01-identity-accounts/design.md:101:3. `POST /auth/signup` with `{ challengeId, code, name, deviceId }`. In one transaction: verify the challenge, create `user` (role `SUBSCRIBER`), insert `identity_key` rows for `PHONE` and `DEVICE`, create `session` (app `CUSTOMER`).
MOD-01-identity-accounts/design.md:121:`POST /admin/users/:id/deactivate` (OPS only). One transaction: set status, end all sessions with reason `DEACTIVATED`. Then publish `user.deactivated`. Records are never deleted (IAM-AC-04).
MOD-01-identity-accounts/design.md:122:For a cook with future meals (IAM-EC-03), MOD-07 subscribes to `user.deactivated` and runs backup for every future working day on which the cook has meals, as if they had reported unavailability.
MOD-01-identity-accounts/design.md:143:| `user.created` | Any account created (MOD-02 listens for COOK) |
MOD-01-identity-accounts/design.md:144:| `user.deactivated` | Deactivation (MOD-07 listens for COOK) |
MOD-01-identity-accounts/design.md:168:| IAM-SEC-08 | `identity_key` holds hashes only; `PAYMENT` holds the gateway's token fingerprint hash |
```

</details>

**🤖 Claude:**

Building. IAM-T-01 migration, IAM-T-02 roles + phone normaliser, and the setting key.

🔧 **Write** `server/migrations/001_iam.sql` (54 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/migrations/001_iam.sql (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/core/phone.js` (35 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/core/phone.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/iam/roles.js` (27 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/roles.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Edit** `server/seed/settings.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/seed/settings.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// Every setting key, with type, default, range and description (DESIGN.md Section 5).
2	// Each module adds its own keys here in its build slot; Ops edits them on OPS-S06.
3	// Keys are "<module>.<name>". Defaults that stand in for an open question are listed in
...
14	    description:
15	      "Meals for a day lock this many minutes before the cook's start time; a request at the cut-off is late (D-02, D-10)",
16	  },
[your edit]
28	];
29	
30	export default SETTINGS;
```

</details>

**🤖 Claude:**

IAM-T-03 repo.

🔧 **Write** `server/src/modules/iam/repo.js` (154 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/repo.js (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

IAM-T-04 OTP service and IAM-T-05 sessions.

🔧 **Write** `server/src/modules/iam/otp.js` (72 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/otp.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/iam/session.js` (46 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/session.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Edit** `server/src/core/auth.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/core/auth.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// core/auth.js: request authentication and role guard (DESIGN.md Sections 4 and 8).
2	//
3	// auth() reads "Authorization: Bearer <token>" and asks the session resolver for the
[your edit]
9	//
[your edit]
12	
13	import { AppError } from './errors.js';
14
```

</details>

🔧 **Edit** `server/test/harness.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/test/harness.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// Test harness (CORE-T-13). `node --test` runs each test file in its own process, so each
2	// file gets a fresh database by calling setupTest() once.
3	//
...
37	 */
38	export function setupTest({ modules, now = DEFAULT_NOW, dbPath = ':memory:', quiet = true } = {}) {
39	  const clock = useFakeClock(now);
[your edit]
43	  const { conn } = bootstrap({ dbPath, ...(modules && { modules }) });
44	  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dabba-uploads-'));
45	  setUploadDir(uploadDir);
46	  const logged = [];
47	  if (quiet) {
48	    setErrorLogger((msg, err) => logged.push({ msg, err }));
```

</details>

🔧 **Edit** `server/test/harness.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/test/harness.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// Test harness (CORE-T-13). `node --test` runs each test file in its own process, so each
2	// file gets a fresh database by calling setupTest() once.
3	//
...
10	// Factories: modules register builders in their slot (IAM: user; COOK: cook; SUB:
11	// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
12	//
[your edit]
17	
18	import fs from 'node:fs';
19	import os from 'node:os';
```

</details>

**🤖 Claude:**

IAM-T-08 to T-15: the service. First a small change so the OTP is sent only after its row commits.

🔧 **Edit** `server/src/modules/iam/otp.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/otp.js has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Edit** `server/src/modules/iam/otp.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/otp.js has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/iam/service.js` (245 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/service.js (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Routes and module registration.

🔧 **Write** `server/src/modules/iam/routes.js` (78 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/routes.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/iam/index.js` (13 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/index.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Edit** `server/src/modules/index.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/index.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// Module registry. Each module (added in its build slot, PLAN.md Section 2) exports:
2	//
3	//   export default {
...
10	// Settings keys are declared in server/seed/settings.js; seed data in server/seed/.
11	// Order follows the build order: MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12.
12	
[your edit]
14	
[your edit]
17	export default modules;
```

</details>

**🤖 Claude:**

Running the existing tests before adding IAM's.

🔧 **Bash** — Run server test suite

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm test 2>&1 | tail -25
```

<details><summary>Result</summary>

```
✔ failed runs are retried up to MAX_ATTEMPTS, then left FAILED (1.751782ms)
✔ weekly, monthly, everyMinutes and workingDaysOnly schedules (0.889837ms)
✔ everyTick jobs run every tick; ctx.once gives per-item idempotency (0.841813ms)
✔ runs interrupted by a crash are marked FAILED and retried (0.362051ms)
✔ paise are integers only (1.836878ms)
✔ 10% of a whole-rupee price is exact (D-09) (0.581697ms)
✔ half-up rounding to the paisa (Q-51) (0.447799ms)
✔ rupee formatting with Indian grouping (0.427716ms)
✔ haversine distance rounded to 0.1 km (Q-01) (0.603099ms)
✔ fake clock replaces now() and can be advanced and restored (3.714456ms)
✔ IST conversions (1.511665ms)
✔ working days are Monday to Friday, holidays not excluded (D-16) (0.277037ms)
✔ workingDays and countWorkingDays include both ends (1.895399ms)
✔ working-day arithmetic and "N working days ago" (0.398739ms)
✔ month bounds (calendar month, Q-41) and week start (0.380411ms)
✔ cut-off: start − 15 min; a request AT the cut-off is late (D-02, D-10) (0.429822ms)
✔ invalid dates are refused (0.504206ms)
ℹ tests 38
ℹ suites 0
ℹ pass 38
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 491.696357
```

</details>

**🤖 Claude:**

IAM-T-16 seed.

🔧 **Write** `server/seed/iam.js` (52 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/seed/iam.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Edit** `server/seed/index.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/seed/index.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// `npm run seed` builds the development data set; `npm run seed:reset` starts from an empty database.
2	//
3	// Steps run in build order. Each module adds its step in its slot (for example IAM-T-16
...
18	      return `${written.length} default(s) written`;
19	    },
20	  },
[your edit]
22	];
23	
24	export function runSeed({ log = console.log } = {}) {
```

</details>

🔧 **Edit** `server/seed/index.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/seed/index.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// `npm run seed` builds the development data set; `npm run seed:reset` starts from an empty database.
2	//
3	// Steps run in build order. Each module adds its step in its slot (for example IAM-T-16
...
9	import { closeDb } from '../src/core/db.js';
10	import { writeDefaults } from '../src/core/settings.js';
11	import { config } from '../src/config.js';
[your edit]
13	
14	const STEPS = [
15	  {
```

</details>

🔧 **Bash** — Migrate and seed a scratch database, count users by role

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && export DABBA_DB=/private/tmp/claude-501/s/823279619686/scratchpad/seedcheck.sqlite && npm run -s migrate && npm run -s seed:reset && npm run -s seed && node -e "
const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.env.DABBA_DB);
console.log(d.prepare('select role,count(*) n from user group by role').all());"
```

<details><summary>Result</summary>

```
migrated 000_core.sql
migrated 001_iam.sql
2 migration(s) applied
Removed /private/tmp/claude-501/s/823279619686/scratchpad/seedcheck.sqlite
migrated 000_core.sql
migrated 001_iam.sql
seed settings: 2 default(s) written
seed iam: 17 user(s) added (ops login: +919800000001)
seed settings: 0 default(s) written
seed iam: 0 user(s) added (ops login: +919800000001)
[
  [Object: null prototype] { role: 'COOK', n: 3 },
  [Object: null prototype] { role: 'FINANCE', n: 1 },
  [Object: null prototype] { role: 'OPS', n: 1 },
  [Object: null prototype] { role: 'RIDER', n: 2 },
  [Object: null prototype] { role: 'SUBSCRIBER', n: 10 }
]
```

</details>

**🤖 Claude:**

Seed works and re-running it adds nothing. Now IAM-T-20: adding the `user` factory and a real login helper to the harness, then the test file.

🔧 **Bash** — Show harness imports and setupTest body

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 18,70p test/harness.js
```

<details><summary>Result</summary>

```
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { bootstrap } from '../src/bootstrap.js';
import { createApp } from '../src/app.js';
import { closeDb } from '../src/core/db.js';
import { useFakeClock } from '../src/core/clock.js';
import { setSessionResolver } from '../src/core/auth.js';
import { setUploadDir, resetAccessRules } from '../src/core/uploads.js';
import { setErrorLogger } from '../src/core/bus.js';
import { setLoggers } from '../src/core/jobs.js';

process.env.NODE_ENV = 'test';

/** Monday 14 Dec 2026, 08:00 IST: a working day, before a 09:00 cook's 08:45 cut-off. */
export const DEFAULT_NOW = '2026-12-14 08:00';

/**
 * Fresh database and fake clock for this test file.
 * opts: { modules, now, dbPath, quiet = true }
 */
export function setupTest({ modules, now = DEFAULT_NOW, dbPath = ':memory:', quiet = true } = {}) {
  const clock = useFakeClock(now);
  // Reset before bootstrap: module init() (IAM) installs the real session resolver and access rules.
… (cut; 53 lines in full)
```

</details>

🔧 **Bash** — Add OTP capture, login helper and user factory to harness

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='test/harness.js'
s=open(p).read()
s=s.replace("""import { setLoggers } from '../src/core/jobs.js';
""","""import { setLoggers } from '../src/core/jobs.js';
import { setOtpSender } from '../src/core/notify.js';
import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import * as iamRepo from '../src/modules/iam/repo.js';
import { toUserDto } from '../src/modules/iam/service.js';
""")
s=s.replace("""  setUploadDir(uploadDir);
  const logged = [];""","""  setUploadDir(uploadDir);
  sentCodes.clear();
  setOtpSender((phone, code) => sentCodes.set(phone, code));
  const logged = [];""")
s=s.replace("""  return { clock, conn, uploadDir, logged };
}""","""  return { clock, conn, uploadDir, logged, otp: { last: lastOtp } };
}

// ---------------------------------------------------------------------------
// One-time codes and login (MOD-01 IAM). setupTest() captures every code that
// core/notify.js would send; lastOtp(phone) reads the latest one.

const sentCodes = new Map(); // phone -> last code sent

export function lastOtp(phone) {
  return sentCodes.get(phone) ?? null;
}

… (cut; 72 lines in full)
```

<details><summary>Result</summary>

```
11:// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
53:  sentCodes.clear();
54:  setOtpSender((phone, code) => sentCodes.set(phone, code));
72:const sentCodes = new Map(); // phone -> last code sent
75:  return sentCodes.get(phone) ?? null;
85:  sentCodes.delete(phone);
170:factories.define('user', (o, { seq }) => {
```

</details>

**🤖 Claude:**

Now the test file, one `test()` per IAM-TC in order.

🔧 **Write** `server/src/modules/iam/iam.test.js` (395 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/iam.test.js (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Tidying two clumsy lines in that file before running.

🔧 **Bash** — Clean test helpers and run the suite

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/iam/iam.test.js'
s=open(p).read()
s=s.replace("""import { sha256 } from './otp.js';""","""import { sha256 } from './otp.js';
import { normalizePhone } from '../../core/phone.js';""")
s=s.replace("code: lastOtp(otp.body && normalized(phone)), name, deviceId","code: lastOtp(normalizePhone(phone)), name, deviceId")
s=s.replace("""const normalized = (p) => (p.startsWith('+') ? p.replace(/\\s/g, '') : `+91${p.replace(/\\D/g, '').replace(/^0/, '')}`);
""","")
s=s.replace("""  t.clock.set('2026-01-13 07:59'.replace('2026-01-13', '2027-01-13'));""","""  t.clock.set('2027-01-13 07:59');""")
open(p,'w').write(s)
EOF
grep -n "normalized\|replace('2026" src/modules/iam/iam.test.js; npm test 2>&1 | grep -E "IAM|✖|ℹ (tests|pass|fail|skipped)" | head -60
```

<details><summary>Result</summary>

```
✔ IAM-TC-01 New subscriber signs up and logs in (82.556645ms)
✔ IAM-TC-02 Sign-up with an existing phone is refused (3.838805ms)
✔ IAM-TC-03 Each role refused on every wrong app (75.234225ms)
✔ IAM-TC-04 Token of one role refused on another role's routes (8.427362ms)
✔ IAM-TC-05 Deactivated user cannot log in (16.112931ms)
✔ IAM-TC-06 Deactivated user's records stay visible (18.477524ms)
﹣ IAM-TC-07 Rider warned at logout with unsynced actions; queue kept (0.127936ms) # Web test (Playwright), built with IAM-T-19 in slot 8
✔ IAM-TC-08 Ops creates staff accounts (10.272367ms)
✔ IAM-TC-09 Non-ops cannot create accounts (12.483884ms)
﹣ IAM-TC-10 Cook account is linked to a cook profile (0.198515ms) # cook_profile is created by COOK-T-03 (slot 2); user.created is checked in IAM-TC-23
✔ IAM-TC-11 Logout ends only that session (8.903243ms)
✔ IAM-TC-12 Deactivating a cook with active subscribers starts unavailability (5.009482ms)
✔ IAM-TC-13 One role per account; phone cannot hold two accounts (5.890013ms)
✔ IAM-TC-14 Phone stored in E.164; device id stored hashed (4.101608ms)
✔ IAM-TC-15 OTP refused at exactly its expiry (7.322801ms)
✔ IAM-TC-16 OTP is single use (9.239406ms)
✔ IAM-TC-17 Sixth attempt refused after 5 wrong codes (9.611323ms)
✔ IAM-TC-18 Expired session gets 401 (8.582934ms)
✔ IAM-TC-19 Deactivation ends all sessions at once (12.979617ms)
✔ IAM-TC-20 Ops revokes all sessions of a user (16.552752ms)
✔ IAM-TC-21 Unauthenticated calls refused except sign-up and login (4.910619ms)
✔ IAM-TC-22 Changing the setting changes OTP life (6.797356ms)
✔ IAM-TC-23 user.created and user.deactivated published after commit (1.266325ms)
✔ IAM extra: PATCH /me updates name and email; list filters and paging (11.78506ms)
ℹ tests 62
… (cut; 28 lines in full)
```

</details>

**🤖 Claude:**

Server side is green: 60 passing, 2 skipped (TC-07 is a web test for slot 8; TC-10 needs COOK in slot 2). Now the screens. Checking the CSS classes and the existing tests in the web scaffold.

🔧 **Bash** — Check web deps, CSS classes, main and helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && ls node_modules >/dev/null 2>&1 && echo "deps ok"; grep -oE "^\.[a-z][a-z0-9-]*( [^{,]*)?" src/styles.css | sort -u | tr '\n' ' '; echo; cat src/main.jsx; sed -n 1,40p src/shared/format.js; cat src/shared/NotificationBell.jsx | head -30
```

<details><summary>Result</summary>

```
deps ok
.badge  .bell  .bell-panel  .bell-panel li  .bell-panel li.unread  .bell-panel ul  .between  .brand  .center  .content  .error  .muted  .narrow  .row  .small  .sr-only  .topbar  .topbar nav  
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './shared/auth.jsx';
import { App } from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
// Display formatting. Money arrives from the server in integer paise (…Paise fields)
// and is never calculated in the app (SEC-B10). Times are shown in IST.

const IST = 'Asia/Kolkata';

function groupIndian(digits) {
  if (digits.length <= 3) return digits;
… (cut; 87 lines in full)
```

</details>

🔧 **Bash** — Inspect base styles for form and table elements

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && grep -nE "^(input|button|table|label|select|form|th|td|h1|a|\.error|\.row|\.narrow|:root)" src/styles.css; wc -l src/styles.css; sed -n 1,30p src/styles.css
```

<details><summary>Result</summary>

```
1::root {
14:a { color: var(--brand); text-decoration: none; }
15:h1 { font-size: 1.5rem; margin: 0 0 0.75rem; }
20:.narrow { max-width: 420px; }
21:.row { display: flex; align-items: center; gap: 0.75rem; }
26:.error { color: var(--error); }
27:button.link { background: none; border: 0; color: var(--brand); cursor: pointer; padding: 0.25rem; font: inherit; }
      34 src/styles.css
:root {
  --brand: #b45309;
  --bg: #fffbeb;
  --fg: #1c1917;
  --muted: #78716c;
  --line: #e7e5e4;
  --error: #b91c1c;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  color: var(--fg);
  background: var(--bg);
}
* { box-sizing: border-box; }
body { margin: 0; }
a { color: var(--brand); text-decoration: none; }
h1 { font-size: 1.5rem; margin: 0 0 0.75rem; }
.topbar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 1rem; background: #fff; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
.topbar nav { display: flex; gap: 1rem; }
… (cut; 38 lines in full)
```

</details>

**🤖 Claude:**

IAM-T-17: login and sign-up screens (IAM-S01–S03).

🔧 **Bash** — Add form and table styles, create screen folders

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && cat >> src/styles.css <<'EOF'

/* Forms and tables (IAM screens; shared by later modules) */
.stack { display: flex; flex-direction: column; gap: 0.75rem; }
.field { display: flex; flex-direction: column; gap: 0.25rem; }
.field > span { font-size: 0.85rem; color: var(--muted); }
input, select, textarea { font: inherit; padding: 0.5rem 0.6rem; border: 1px solid var(--line); border-radius: 6px; background: #fff; color: var(--fg); }
input:focus, select:focus, textarea:focus { outline: 2px solid var(--brand); outline-offset: 0; }
button.primary, button.secondary, button.danger { font: inherit; padding: 0.5rem 0.9rem; border-radius: 6px; cursor: pointer; border: 1px solid var(--brand); }
button.primary { background: var(--brand); color: #fff; }
button.secondary { background: #fff; color: var(--brand); }
button.danger { background: #fff; color: var(--error); border-color: var(--error); }
button:disabled { opacity: 0.5; cursor: default; }
.code-input { font-size: 1.5rem; letter-spacing: 0.4em; text-align: center; }
.card { background: #fff; border: 1px solid var(--line); border-radius: 8px; padding: 1rem; }
.filters { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.75rem; }
table.list { width: 100%; border-collapse: collapse; background: #fff; }
table.list th, table.list td { text-align: left; padding: 0.5rem; border-bottom: 1px solid var(--line); font-size: 0.9rem; }
table.list th { color: var(--muted); font-weight: 600; }
.status-ACTIVE { color: #15803d; }
.status-DEACTIVATED { color: var(--error); }
dl.facts { display: grid; grid-template-columns: max-content 1fr; gap: 0.35rem 1rem; margin: 0 0 1rem; }
dl.facts dt { color: var(--muted); }
dl.facts dd { margin: 0; }
EOF
mkdir -p src/shared/auth src/ops/users
```

🔧 **Write** `web/src/shared/auth/device.js` (13 lines)

🔧 **Write** `web/src/shared/auth/apps.js` (21 lines)

🔧 **Write** `web/src/shared/auth/AuthFlow.jsx` (212 lines)

🔧 **Write** `web/src/shared/LoginPage.jsx` (26 lines)

<details><summary>Result</summary>

```
(Bash completed with no output)
```

</details>

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/shared/auth/device.js (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/shared/auth/apps.js (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/shared/auth/AuthFlow.jsx (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/shared/LoginPage.jsx has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

IAM-T-18: Ops users list, add user and user detail (IAM-S04–S06).

🔧 **Write** `web/src/ops/users/UsersList.jsx` (111 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/ops/users/UsersList.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/ops/users/AddUser.jsx` (72 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/ops/users/AddUser.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/ops/users/UserDetail.jsx` (160 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/ops/users/UserDetail.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/ops/routes.jsx` (35 lines)

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/ops/routes.jsx has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Fixing a button nested inside a link (invalid HTML), then building the web app.

🔧 **Bash** — Fix nested button, build web and run web tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && python3 - <<'EOF'
p='src/ops/users/UsersList.jsx'
s=open(p).read()
s=s.replace("""          <Link to="new">
            <button type="button" className="primary">
              Add user
            </button>
          </Link>""","""          <button type="button" className="primary" onClick={() => navigate('new')}>
            Add user
          </button>""")
s=s.replace("import { Link } from 'react-router-dom';","import { Link, useNavigate } from 'react-router-dom';")
s=s.replace("""  const { user } = useAuth();
""","""  const { user } = useAuth();
  const navigate = useNavigate();
""",1)
open(p,'w').write(s)
EOF
npm run build 2>&1 | tail -15 && npm test 2>&1 | grep -E "ℹ (pass|fail)"
```

<details><summary>Result</summary>

```
rendering chunks...
computing gzip size...
dist/manifest.webmanifest                          0.32 kB
dist/index.html                                    0.56 kB │ gzip:  0.33 kB
dist/assets/index-DTAsvl3y.css                     2.92 kB │ gzip:  1.11 kB
dist/assets/workbox-window.prod.es5-BBnX5xw4.js    5.75 kB │ gzip:  2.36 kB
dist/assets/index-CPKGsi9o.js                    283.24 kB │ gzip: 89.73 kB
✓ built in 1.16s

PWA v1.3.0
mode      generateSW
precache  7 entries (285.93 KiB)
files generated
  dist/sw.js
  dist/workbox-2fbc6a65.js
ℹ pass 2
ℹ fail 0
```

</details>

**🤖 Claude:**

Web builds. A quick end-to-end smoke check against a real server process on the seeded scratch database (dev OTP read from the server log):

🔧 **Bash** — Start server on scratch DB, log in as seeded ops via OTP, call APIs, stop it

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && SP=/private/tmp/claude-501/s/823279619686/scratchpad; DABBA_DB=$SP/seedcheck.sqlite DABBA_JOBS=off PORT=3999 node src/server.js > $SP/server.log 2>&1 & PID=$!; sleep 1
C=$(curl -s -XPOST localhost:3999/api/v1/auth/otp -H 'content-type: application/json' -d '{"phone":"98000 00001","purpose":"LOGIN","app":"OPS"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).challengeId')
CODE=$(grep -o 'OTP] +919800000001: [0-9]*' $SP/server.log | tail -1 | awk '{print $3}')
TOK=$(curl -s -XPOST localhost:3999/api/v1/auth/login -H 'content-type: application/json' -d "{\"challengeId\":$C,\"code\":\"$CODE\",\"app\":\"OPS\",\"deviceId\":\"smoke\"}" | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s localhost:3999/api/v1/me -H "authorization: Bearer $TOK"; echo
curl -s "localhost:3999/api/v1/admin/users?role=COOK" -H "authorization: Bearer $TOK" | node -pe 'JSON.parse(require("fs").readFileSync(0)).items.map(u=>u.name).join(", ")'
curl -s -o /dev/null -w "%{http_code}\n" localhost:3999/ops/users
kill $PID
```

<details><summary>Result</summary>

```
{"id":1,"role":"OPS","name":"Asha Ops","phone":"+919800000001","email":null,"app":"OPS"}
Sunita Cook, Meena Cook, Kamala Cook
200
```

</details>

**🤖 Claude:**

Smoke check passed: the seeded ops user logged in with the code from the server log, and the API and the `/ops/users` page both responded. Server stopped. Now ticking the checklists.

🔧 **Bash** — Tick IAM tasks and update progress tracker

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
import re
p='MOD-01-identity-accounts/tasks.md'
s=open(p).read()
for n in list(range(1,19))+[20]:
    s=s.replace(f"- [ ] **IAM-T-{n:02d}**", f"- [x] **IAM-T-{n:02d}**")
for n in range(1,5):
    s=s.replace(f"- [ ] **IAM-AC-{n:02d}**", f"- [x] **IAM-AC-{n:02d}**")
s=s.replace("| Status | Not started |","| Status | Slot 1 built (19 / 20); IAM-T-19 and IAM-AC-05 finish in slot 8 |")
s=s.replace("- [ ] Every route in later modules can use `auth()` and `guard()`.","- [x] Every route in later modules can use `auth()` and `guard()`.")
s=s.replace("- [ ] `user.created` and `user.deactivated` are published after commit.","- [x] `user.created` and `user.deactivated` are published after commit.")
open(p,'w').write(s)

p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slot 0 (Core) done; slot 1 next |","| Status | Slot 0 (Core) and slot 1 (IAM, except IAM-T-19 for slot 8) done; slot 2 next |")
s=s.replace("| 1 | MOD-01 IAM | [tasks](MOD-01-identity-accounts/tasks.md) | 20 | 5 | 0 / 20 |","| 1 | MOD-01 IAM | [tasks](MOD-01-identity-accounts/tasks.md) | 20 | 5 | 19 / 20 |")
s=s.replace("| **15 / 215** |","| **34 / 215** |")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 1, IAM):**

- `auth()` stays in `core/auth.js` with a pluggable resolver; IAM's `init()` installs `modules/iam/session.js` `resolveToken`. `req.user` is `{ id, role, app, sessionId }`.
- Harness: `setupTest()` now resets the session resolver *before* bootstrap (it used to wipe IAM's), captures every OTP (`lastOtp(phone)`), and offers `login(http, user)` and the `user` factory.
- `GET /admin/users/:id` (OPS, FINANCE) added for IAM-S06 and IAM-AC-04 (named in IAM design Section 10, not in its API table).
- Seed: ops login `+919800000001`; the code is printed to the server log.

## 3. Stubs to Remove""")
open(p,'w').write(s)
EOF
grep -n "IAM-T-19\|IAM-AC-05\|Status" MOD-01-identity-accounts/tasks.md; grep -n "MOD-01\|Total" TASKS.md | head -3
```

<details><summary>Result</summary>

```
10:| Status | Slot 1 built (19 / 20); IAM-T-19 and IAM-AC-05 finish in slot 8 |
18:**Built in another slot:** IAM-T-19 (slot 8, with DLV).
40:- [ ] **IAM-T-19** *(build in slot 8 with DLV)* Screen IAM-S07: rider logout warning that reads the IndexedDB queue count; logout never clears the queue — needs DLV-T-14, DLV-T-17
51:- [ ] **IAM-AC-05** Web test: 2 queued rider actions → warning shown on logout; after re-login the queue is intact and syncs (IAM-T-19)
16:| 1 | MOD-01 IAM | [tasks](MOD-01-identity-accounts/tasks.md) | 20 | 5 | 19 / 20 |
29:| | **Total** | | **215** | **110** | **34 / 215** |
```

</details>

🔧 **Bash** — Final full test run, remove scratch database

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm test 2>&1 | grep -E "ℹ (tests|pass|fail|skipped)"; rm -f /private/tmp/claude-501/s/823279619686/scratchpad/seedcheck.sqlite*
```

<details><summary>Result</summary>

```
ℹ tests 62
ℹ pass 60
ℹ fail 0
ℹ skipped 2
```

</details>

**🤖 Claude:**

## MOD-01 IAM — build report

**Built:** IAM-T-01 to T-18, and T-20 · **Pulled forward:** none · **Left for later:** IAM-T-19, the rider logout warning. It needs the offline queue from DLV-T-14 and T-17, so it is built in slot 8.
**Tests:** 60 passing, 0 failing, 2 skipped, out of 62 (`npm test`). The web app builds and its tests pass. · **AC coverage:** 4 of 5 ACs have a passing test. IAM-AC-05 is a web test and comes with T-19.

I also started a real server on a seeded scratch database. The seeded ops user logged in with the code printed to the server log, then listed the cooks, and `/ops/users` loaded.

### Files
- [migrations/001_iam.sql](server/migrations/001_iam.sql): the four tables `user`, `otp_challenge`, `session` and `identity_key`, as in design Section 4.
- [src/core/phone.js](server/src/core/phone.js): turns phone numbers into E.164 form; numbers without a country code are taken as Indian (+91).
- `src/modules/iam/`: [roles.js](server/src/modules/iam/roles.js), [repo.js](server/src/modules/iam/repo.js), [otp.js](server/src/modules/iam/otp.js), [session.js](server/src/modules/iam/session.js), [service.js](server/src/modules/iam/service.js), [routes.js](server/src/modules/iam/routes.js), [index.js](server/src/modules/iam/index.js) and [iam.test.js](server/src/modules/iam/iam.test.js).
- [src/core/auth.js](server/src/core/auth.js): only the header comment changed. IAM's `init()` plugs in the real session check, so `auth()` and `guard()` are ready for every later module.
- [test/harness.js](server/test/harness.js): fixed a bug where `setupTest()` removed IAM's session check after start-up. Added OTP capture (`lastOtp`), a real `login(http, user)` helper and the `user` factory.
- [seed/iam.js](server/seed/iam.js): 1 ops, 1 finance, 3 cooks, 2 riders and 10 subscribers. Running it again adds nothing. Ops logs in with `+919800000001`.
- Web: [shared/auth/](web/src/shared/auth/) and [LoginPage.jsx](web/src/shared/LoginPage.jsx) for screens S01–S03; [ops/users/](web/src/ops/users/) and the routes for S04–S06; form and table styles.
- `modules/MOD-01…/tasks.md` and `modules/TASKS.md`: boxes ticked, MOD-01 shows 19 / 20, and I added build notes for slot 1.

### Settings added
| Key | Default | For |
|---|---|---|
| `iam.otpTtlSeconds` | 300 (range 30–3600) | Q-36: how long a one-time code is valid |

### Things the documents did not settle
- **The documents contradict each other on creating cook profiles.** Design 5.5 and IAM-T-12 say MOD-02 creates the `cook_profile` "in the same transaction" by listening to `user.created`. But events only reach listeners after the transaction commits (DESIGN.md 6.1). Slot 2 has to choose: drop "same transaction" from the docs, or have IAM call COOK's service directly. IAM-TC-10 is skipped until then.
- **`GET /admin/users/:id`** (OPS and FINANCE) is named in design Section 10 and needed by screen S06, but it is missing from the API table in Section 6. I built it.
- **Deactivation reason:** the data model has no column for it, so it is kept only in the `user.deactivated` event record.
- **Self-deactivation is refused** (409). This is my own proposal, marked in `service.js`. Possible question Q-62: "Can an ops user deactivate their own account, or the last ops account?"
- **Error code for a wrong, expired or used OTP:** 401 `UNAUTHENTICATED`, with `details.reason`. No shared code covers this.
- **The +91 default for numbers without a country code** follows from the single Indian launch city. It is not stated anywhere.

### Not automated
- IAM-TC-07 / IAM-AC-05: rider logout warning (Playwright), slot 8.
- IAM-TC-10: cook profile linked to the account, slot 2.
- IAM-TC-06: I tested only that the user record stays readable. The ops meal list and the finance ledger checks wait for ORD and FIN.

Nothing is committed. Next, I suggest running `spec-conformance-review` on MOD-01.

---

### 👤 User · 22:40

`/spec-conformance-review mod-1`

_(skill instructions loaded)_

🔧 **Bash** — Read conformance checklist and security baseline

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && cat .claude/skills/spec-conformance-review/references/checklist.md; grep -n "SEC-B0[1-9]\|SEC-B1[0-2]" modules/MODULES.md | head -15
```

<details><summary>Result</summary>

```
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
… (cut; 93 lines in full)
```

</details>

**🤖 Claude:**

Scope: MOD-01 IAM, tasks IAM-T-01 to T-18 and T-20. IAM-T-19 is deferred to slot 8. Collecting line references and running the cross-cutting greps.

🔧 **Bash** — Gather line numbers for traceability

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -rn "new Date(\|Date.now(\|Date.parse" src/modules/iam src/core/phone.js; echo ---; grep -n "export function\|publish(\|throw fail\|AppError(\|Analyst\|return { refused\|deactivated: true\|wrongApp" src/modules/iam/service.js; echo ---; grep -n "r\.\(get\|post\|patch\)" src/modules/iam/routes.js; echo ---; grep -n "MAX_ATTEMPTS\|EXPIRED\|>= c\|settings.get\|afterCommit" src/modules/iam/otp.js; grep -n "TOUCH\|status !==\|SESSION_TTL" src/modules/iam/session.js; grep -n "SESSION_TTL_MS\|OPS:" src/modules/iam/roles.js
```

<details><summary>Result</summary>

```
src/modules/iam/otp.js:29:    const expiresAt = new Date(now().getTime() + ttlMs).toISOString();
src/modules/iam/session.js:20:  const expiresAt = new Date(now().getTime() + SESSION_TTL_MS[app]).toISOString();
src/modules/iam/session.js:44:  if (now().getTime() - Date.parse(row.last_seen_at) >= TOUCH_EVERY_MS) repo.touchSession(row.session_id, at);
---
18:export function toUserDto(u) {
35:  if (!phone) throw new AppError('VALIDATION', 400, { problems: [{ field: 'phone', issue: 'not a valid phone number' }] });
41:  if (!u) throw fail('NOT_FOUND', 'User not found', { userId: id });
48:  return new AppError('UNAUTHENTICATED', 401, details, otp.messageFor(result.reason));
60:    throw fail('DUPLICATE', 'An account with this phone number already exists', { field: 'phone' });
63:  publish('user.created', { userId: id, role, createdBy }, conn);
75:export function requestOtp({ phone: rawPhone, purpose }) {
79:    if (user) throw fail('DUPLICATE', 'Account exists, please log in', { field: 'phone' });
93:export function signup({ challengeId, code, name, deviceId }) {
96:    if (!v.ok) return { refused: v };
106:  if (out.duplicate) throw fail('DUPLICATE', 'Account exists, please log in', { field: 'phone' });
118:export function login({ challengeId, code, app, deviceId }) {
121:    if (!v.ok) return { refused: v };
123:    if (!user) return { refused: { reason: 'NOT_FOUND' } };
124:    if (user.status !== 'ACTIVE') return { deactivated: true };
125:    if (!canUseApp(user.role, app)) return { wrongApp: user.role };
131:  if (out.deactivated) throw fail('FORBIDDEN', 'This account has been deactivated', { reason: 'DEACTIVATED' });
132:  if (out.wrongApp) {
133:    throw fail('FORBIDDEN', 'This account cannot use this app', { reason: 'WRONG_APP', app: ROLE_APP[out.wrongApp] });
142:export function logout(reqUser) {
146:export function me(reqUser) {
… (cut; 67 lines in full)
```

</details>

**🤖 Claude:**

Tests next, then a concrete check of one suspected gap: the phone search on the users list.

🔧 **Bash** — Run tests and probe phone search with spaced input

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm test 2>&1 | grep -E "IAM|ℹ (tests|pass|fail|skipped)"; cat > /private/tmp/claude-501/s/823279619686/scratchpad/q.test.mjs <<'EOF'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, factories } from '/Users/coditas/Desktop/AI Assignment/Assignment 1/server/test/harness.js';
import * as service from '/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/iam/service.js';
setupTest();
test('phone search as displayed', () => {
  factories.build('user', { phone: '+919800000001', name: 'Asha' });
  for (const q of ['9800000001', '98000 00001', '+91 98000 00001']) console.log(JSON.stringify(q), service.listUsers({ q }).items.length);
});
EOF
node --test /private/tmp/claude-501/s/823279619686/scratchpad/q.test.mjs 2>&1 | grep '^"'
```

<details><summary>Result</summary>

```
✔ IAM-TC-01 New subscriber signs up and logs in (88.638633ms)
✔ IAM-TC-02 Sign-up with an existing phone is refused (4.214354ms)
✔ IAM-TC-03 Each role refused on every wrong app (78.231447ms)
✔ IAM-TC-04 Token of one role refused on another role's routes (7.856608ms)
✔ IAM-TC-05 Deactivated user cannot log in (16.502054ms)
✔ IAM-TC-06 Deactivated user's records stay visible (19.285518ms)
﹣ IAM-TC-07 Rider warned at logout with unsynced actions; queue kept (0.134093ms) # Web test (Playwright), built with IAM-T-19 in slot 8
✔ IAM-TC-08 Ops creates staff accounts (10.96305ms)
✔ IAM-TC-09 Non-ops cannot create accounts (12.976527ms)
﹣ IAM-TC-10 Cook account is linked to a cook profile (0.201491ms) # cook_profile is created by COOK-T-03 (slot 2); user.created is checked in IAM-TC-23
✔ IAM-TC-11 Logout ends only that session (9.033788ms)
✔ IAM-TC-12 Deactivating a cook with active subscribers starts unavailability (5.281406ms)
✔ IAM-TC-13 One role per account; phone cannot hold two accounts (5.858586ms)
✔ IAM-TC-14 Phone stored in E.164; device id stored hashed (4.278663ms)
✔ IAM-TC-15 OTP refused at exactly its expiry (6.142905ms)
✔ IAM-TC-16 OTP is single use (8.687327ms)
✔ IAM-TC-17 Sixth attempt refused after 5 wrong codes (9.169414ms)
✔ IAM-TC-18 Expired session gets 401 (8.405628ms)
✔ IAM-TC-19 Deactivation ends all sessions at once (12.849409ms)
✔ IAM-TC-20 Ops revokes all sessions of a user (27.122833ms)
✔ IAM-TC-21 Unauthenticated calls refused except sign-up and login (5.823283ms)
✔ IAM-TC-22 Changing the setting changes OTP life (7.81274ms)
✔ IAM-TC-23 user.created and user.deactivated published after commit (1.367071ms)
✔ IAM extra: PATCH /me updates name and email; list filters and paging (12.429485ms)
ℹ tests 62
… (cut; 31 lines in full)
```

</details>

**🤖 Claude:**

# Spec Conformance Review — MOD-01 IAM

**Scope:** MOD-01 IAM, tasks IAM-T-01 to T-18 and T-20. IAM-T-19 (rider logout warning, IAM-AC-05) is left for slot 8 by PLAN.md Section 2. Nothing was pulled forward.
**Verdict:** The module conforms for slot 1. There are no Critical or High findings. Two document conflicts need a decision before slot 2.
**Tests:** 60 passing, 0 failing, 2 skipped, 62 in total. TC-07 is a web test for slot 8; TC-10 needs COOK from slot 2. · **ACs:** 4 of 5 met. AC-05 waits for slot 8.
**Findings:** 0 Critical · 0 High · 4 Medium · 4 Low

## Traceability matrix

| Item | Status | Code | Test |
|---|---|---|---|
| IAM-AC-01 sign-up and login | Met | `src/modules/iam/service.js:93`, `:118` | TC-01 ✅ |
| IAM-AC-02 duplicate sign-up refused | Met | `service.js:79` (409 `DUPLICATE`, no code sent) | TC-02, TC-13 ✅ |
| IAM-AC-03 role only on its own app | Met | `service.js:125`, `roles.js`, `core/auth.js` `guard()` | TC-03, TC-04 ✅ |
| IAM-AC-04 deactivated user cannot log in; records still visible | Met, for this slot | `service.js:206`, `:124`; `GET /admin/users/:id` | TC-05, TC-06 ✅ (meal and ledger parts wait for ORD and FIN) |
| IAM-AC-05 rider logout warning | N/A (slot 8) | — | TC-07 skipped |
| IAM-RL-01 role → app | Met | `roles.js` `ROLE_APP`; web `RequireArea` | TC-03 ✅ |
| IAM-WF-01 sign-up | Met | `service.js:75`, `:93` | TC-01, TC-02, TC-14 ✅ |
| IAM-WF-02 staff accounts (Q-37) | Met | `service.js:166`, `routes.js:65` | TC-08, TC-09 ✅ |
| IAM-WF-02 step 3: cook profile | N/A (COOK-T-03, slot 2) | `user.created` published `service.js:63` | TC-10 skipped, TC-23 ✅ |
| IAM-WF-03 login | Met | `service.js:118–135` | TC-03, TC-15–17 ✅ |
| IAM-WF-04 logout | Met (rider queue part in slot 8) | `service.js:142` | TC-11 ✅ |
| IAM-WF-05 deactivate | Met | `service.js:206–217` | TC-05, TC-06, TC-19 ✅ |
| IAM-EC-01 repeat trial | N/A (MOD-04); keys stored | `service.js` `addKey` | TC-14 ✅ |
| IAM-EC-02 rider unsynced queue | N/A (slot 8) | — | — |
| IAM-EC-03 deactivated cook | Met (IAM's part: the event) | `service.js:214` | TC-12 ✅ |
| IAM-SEC-01 authenticate every request | Met | `routes.js:57–73`, `session.js:39` | TC-21 ✅ |
| IAM-SEC-02 server-side role check | Met | `guard()` on every admin route | TC-04, TC-09 ✅ |
| IAM-SEC-03 rate limit and lockout | N/A (out of scope, DESIGN.md §8) | — | — |
| IAM-SEC-04 OTP hashed, short-lived, single use, 5 tries | Met | `otp.js:24–59` | TC-15, 16, 17, 22 ✅ |
| IAM-SEC-05 sessions expire; deactivation ends them | Met | `session.js:20`, `:43`; `service.js:213` | TC-18, TC-19 ✅ |
| IAM-SEC-06 two-factor login (Q-58) | N/A (out of scope) | — | — |
| IAM-SEC-07 ops ends a user's sessions (Q-59) | Met | `service.js:222` | TC-20 ✅ |
| IAM-SEC-08 identity keys stored as hashes only | Met; the payment-key path is untested | `service.js` `addKey`, `iam.addPaymentKey` | TC-14 ✅ |
| IAM-SEC-09 audit log | N/A (out of scope); `created_by` and `deactivated_by` recorded | `repo.js` | TC-08 ✅ |
| Design §3 Q-36: `iam.otpTtlSeconds` | Met: setting, read when the code is created | `seed/settings.js`, `otp.js:28` | TC-22 ✅ |
| Design §3 Q-38: one account per phone | Met | `001_iam.sql` UNIQUE, `service.js:59` | TC-13 ✅ |
| Design §3 Q-30, Q-54, Q-07, Q-59 | Met | routes and guards, `addKey` | TC-03, 21, 14, 20 ✅ |
| Design §4 data model | Met (plus a role/status index and an `end_reason` CHECK) | `migrations/001_iam.sql` | migration runs in every test |
| Design §5.3 `last_seen_at` updated at most once a minute | Met, untested | `session.js:44` | — |
| `POST /auth/otp`, `/auth/signup`, `/auth/login` (public) | Met | `routes.js:52–54` | TC-01, 02, 21 ✅ |
| `POST /auth/logout`, `GET /me`, `PATCH /me` | Met | `routes.js:57–62` | TC-11, extra ✅ |
| `POST /admin/users` (OPS) | Met | `routes.js:65` | TC-08, 09 ✅ |
| `GET /admin/users` (OPS, FINANCE) with paging | Met; phone search is incomplete (SC-04) | `routes.js:68` | TC-06, extra ✅ |
| `GET /admin/users/:id` | Doc conflict (SC-02) | `routes.js:69` | TC-06, 20 ✅ |
| `POST /admin/users/:id/deactivate` (OPS) | Met | `routes.js:70` | TC-05 ✅ |
| `POST /admin/users/:id/sessions/revoke` (OPS) | Met | `routes.js:73` | TC-20 ✅ |
| Events `user.created` and `user.deactivated` sent after commit | Met | `service.js:63`, `:214` | TC-23 ✅ |
| Seed (IAM-T-16) | Met, untested | `seed/iam.js` | checked by hand only |
| Screens S01–S06 | Met (inspected, not tested) | `web/src/shared/auth/`, `web/src/ops/users/` | — |

Cross-cutting checks found nothing:
- **Time:** every "now" comes from `core/clock.js`.
- **Transactions:** check-then-write runs inside `tx.immediate`, and the phone is re-read inside it.
- **Money, meal status, idempotency, jobs:** none in this module.
- **Records:** nothing is deleted.

## Findings

### SC-01 · Medium · Confirmed · Doc conflict · The cook profile cannot be created "in the same transaction"
- **Document:** `MOD-01…/design.md` §5.5 says "For `COOK`, MOD-02 creates an empty `cook_profile` in the same transaction". `plan.md` IAM-T-12 says "publish `user.created` so MOD-02 can create … in the same transaction". But `DESIGN.md` §6.1 says the event bus publishes after commit.
- **Code:** `service.js:63` publishes; `core/bus.js` runs listeners only after the commit.
- **Problem:** A listener on `user.created` runs after the user row has committed. If MOD-02's insert fails, the cook account exists with no profile, which breaks the "same transaction" promise.
- **Fix:** Decide before slot 2. Either change design §5.5 and IAM-T-12 to "after commit", with the COOK listener creating the profile idempotently, or have `createStaff` call `cook.createEmptyProfile(userId, conn)` inside the transaction.

### SC-02 · Medium · Confirmed · Doc conflict · `GET /admin/users/:id` is not in the API table
- **Document:** design §10 and TC-06 use "ops `GET /admin/users/:id`", and screen S06 needs it. Design §6 does not list it, so no document gives its roles.
- **Code:** `routes.js:69` builds it for `guard('OPS', 'FINANCE')`.
- **Problem:** The endpoint and the roles allowed on it are not traceable to a document.
- **Fix:** Add a row to design §6: `GET /admin/users/:id`, roles OPS and FINANCE, result is the user plus their open sessions. FINANCE follows from IAM-AC-04 ("visible to ops and finance").

### SC-03 · Medium · Confirmed · Untraced · An ops user cannot deactivate their own account
- **Document:** none. Spec §12 (Analyst Proposals) does not list it, and it has no Q number.
- **Code:** `service.js:210–211` is marked `// Analyst proposal`. `web/src/ops/users/UserDetail.jsx` also disables the button.
- **Problem:** An ops user deactivating their own account gets 409 `INVALID_STATE`. No document says that.
- **Fix:** Add it to spec §12. Raise **Q-62**: "Can an ops user deactivate their own account, or the last active ops account?" Then add Q-62 to `MODULES.md` §5.2 and to DESIGN.md §9.

### SC-04 · Medium · Confirmed · Partial · Phone search misses numbers typed with spaces or +91
- **Document:** design §8 IAM-S04: "search by name or phone".
- **Code:** `repo.js` `listUsers` matches the raw text with `LIKE`.
- **Problem:** Searching for user `+919800000001`:
  - `q=9800000001` finds them.
  - `q="98000 00001"` and `q="+91 98000 00001"` find nothing, and the second is exactly how the list shows the number (`displayPhone`). I confirmed this with a scratch test.
- **Fix:** In `listUsers`, also match the query with spaces and dashes removed (or normalised) against `phone`. Add a test.

### SC-05 · Low · Confirmed · Untraced · Phone rules go beyond "normalise to E.164"
- **Document:** IAM-T-02 says only "phone normaliser to E.164".
- **Code:** `src/core/phone.js` assumes +91 when there is no country code, and refuses Indian numbers that do not start with 6–9.
- **Problem:** `+91 55555 12345` is refused with 400. No document sets that limit.
- **Fix:** Mark both rules "Derived" (from the one Indian launch city) or "Analyst proposal" in the code and in spec §12.

### SC-06 · Low · Confirmed · Untraced · The error code for a wrong or expired code is not in any document
- **Document:** design §5.2 lists the checks but no error code. DESIGN.md §4 has no OTP code.
- **Code:** `service.js:48` returns 401 `UNAUTHENTICATED` with `details.reason` set to `EXPIRED`, `USED`, `TOO_MANY_ATTEMPTS` or `WRONG_CODE`.
- **Fix:** Record the code and the reasons in design §6, or add a shared `OTP_INVALID` code to DESIGN.md §4.

### SC-07 · Low · Confirmed · Untested · Three behaviours that work but have no test
- The `last_seen_at` update throttle (`session.js:44`).
- `iam.addPaymentKey` (IAM-SEC-08 PAYMENT keys).
- The seed counts and the fact that re-running the seed adds nothing (IAM-T-16).
- **Fix:** Add three small tests to `iam.test.js`.

### SC-08 · Low · Confirmed · Deviates (minor) · Response shape and file location differ slightly from the documents
- `GET /me` also returns `email`, which design §6 does not list (`{ id, role, name, phone, app }`).
- The `user.deactivated` payload carries `by`, `reason` and `sessionsEnded`.
- IAM-T-06 names `core/auth.js`, but the session check lives in `modules/iam/session.js` and is plugged into `core/auth.js`.
- **Fix:** Update design §6 and §7 and the plan's file column to match.

## Tasks ticked but not done
None. Every ticked IAM task has its code, and its tests pass. The Done count in `modules/TASKS.md` (19 / 20) matches.

## Untraced behaviour
- `service.js:211`: self-deactivation refused. Suggested Q-62 (SC-03).
- `core/phone.js`: +91 default and the 6–9 rule (SC-05).
- A code used for the wrong app is still spent, so the user must ask for a new code. Behaviour is harmless and not documented. Suggested Q-63: "Should a login code tried against the wrong app stay usable?"

## Limits
- I inspected the screens by reading the code. They were not run in a browser, and the web tests cover only the formatting helpers.
- The meal and ledger parts of IAM-AC-04 cannot be checked until ORD and FIN exist.
- Security controls IAM-SEC-03, -06 and -09 are out of scope by DESIGN.md §8.

## Out of scope, noticed
- In `web/src/shared/api.js`, any 401 runs the sign-out handler, including a wrong code on the login page. It is harmless there but worth noting (ux-review).

I can fix SC-04 and SC-07 now, and update design §6 and §7 and spec §12 for SC-02, SC-03, SC-05, SC-06 and SC-08. I can also add Q-62 and Q-63 to `MODULES.md` §5.2 and DESIGN.md §9. SC-01 needs your call: should the cook profile be created after commit (change the docs), or inside the same transaction through a direct COOK service call?

---

### 👤 User · 22:44

`/build-module`

_(skill instructions loaded)_

**🤖 Claude:**

No module was named, so I'm taking the next slot in `modules/TASKS.md`. Slot 1 (IAM) is done apart from IAM-T-19, which waits for slot 8, so the next slot is **slot 2, MOD-02 COOK**. Reading its documents first.

🔧 **Bash** — Read MOD-02 spec

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-02-cook-profile-menu" && cat spec.md
```

🔧 **Bash** — Read MOD-02 design

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-02-cook-profile-menu" && cat design.md
```

🔧 **Bash** — Read MOD-02 plan and task list

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-02-cook-profile-menu" && cat plan.md; grep -n "\- \[" tasks.md | head -40
```

🔧 **Bash** — Read MOD-02 test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-02-cook-profile-menu" && cat test-cases.md
```

<details><summary>Result</summary>

```
# MOD-02 COOK — Cook Profile, Menu & Pricing: Design

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

The cook keeps a profile (kitchen location, cooking start time, dietary capabilities), publishes one dish per working day per week, declares meals per day, and sets their own price. Price and capacity keep full history. Other modules read these values through `cook.service`.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| COOK-WF-04 step 1 (Q-02) | D-08: priced **per meal** × working days | `price_version.price_paise` is a **per-meal** price |
| COOK-WF-04 step 4 (Q-16a) | D-09: 10% **added on top**; cook gets 100% of their price | Customer sees `mealPrice = cookPrice + 10%` |
| COOK-WF-04 step 3, COOK-RL-03, COOK-EC-04 (Q-16b, C-4) | D-12: new price applies to existing subscribers **from their next month** | New price applies at once to new purchases and renewals. Every subscription freezes the price it was bought at (MOD-03), so paid months never change |
| COOK-WF-02 step 1 (Q-34) | D-16: Monday–Friday | Menu has 5 days, Mon–Fri |
| (new) | D-10: cut-off is 15 min before the cook starts cooking | Profile gets `cooking_start_time` (Q-11b default: per cook) |
| (new) | D-13, D-15: backup is nearest cook whose menu matches the diet | Profile keeps location and diet capabilities used by MOD-07 |

… (cut; 202 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-02 COOK — Cook Profile & Menu: Test Cases

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 2, 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/cook/cook.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `COOK-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security / v0.3 decision, P3 = interim default (**Until Q-xx**). Money in integer paise. Times on the fake clock, IST.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | `COOK`, profile complete, kitchen at a set lat/lng, `cooking_start_time 09:00`, price ₹120, capacity 10 per day |
| `cook2` | Second `COOK`, used for ownership checks |
| `sub1` | `SUBSCRIBER` with an active subscription to `cook1`, price snapshot ₹120 |
| `ops1` | `OPS` |
| Clock | Wednesday 2026-12-16 10:00 IST unless stated; "next week" starts Monday 2026-12-21 |

## 3. Test Cases
… (cut; 85 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-02 COOK — Cook Profile, Menu & Pricing: Specification

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A2 Cook (write), A1 Customer (read) |
| Status | Draft |

## 1. Purpose

Let a home cook publish what they will cook each week, how many meals they can make, and what they charge. Other modules read these values: subscribers see the menu and price (MOD-03), and allocation never goes above capacity (MOD-06, MOD-07).

## 2. Scope

| In scope | Out of scope |
|---|---|
| Cook profile, including kitchen location | Cook onboarding, verification, hygiene (Section 8) |
| Weekly menu | Daily order list for the cook (MOD-06) |
| Declared capacity | Reporting "cannot cook today" (MOD-07) |
| Cook's own price and price history | Payouts (MOD-13) |

## 3. Traced Requirements

| Ref | Requirement |
… (cut; 157 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-02 COOK — Cook Profile, Menu & Pricing: Build Plan

| Field | Value |
|---|---|
| Module | MOD-02 · Code `COOK` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Cook profile (location, cooking start time, diet capabilities), one dish per working day per week, meals per day, and the cook's own per-meal price, with full history for capacity and price. Expose `cook.service` read functions that SUB, CHG, ORD, BKP, PRM and FIN use.

Follows v0.3: per-meal price (D-08), 10% added on top (D-09), new price from the subscriber's next month (D-12), Monday–Friday (D-16), cut-off from the cook's start time (D-10).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-01 IAM | Cook accounts, `auth()`, `guard()`, `user.created` event |
| CORE-T-09 | `core/calendar.js` (Mondays, working days, IST) |
| CORE-T-10 | `core/geo.js` (haversine distance) |
| CORE-T-08 | `core/money.js` (`roundHalfUp`) |
… (cut; 119 lines in full)
```

</details>

**🤖 Claude:**

Before writing code I need two decisions from you. One is SC-01 from the review; this slot builds the cook-profile listener it concerns. The other is a new conflict inside the MOD-02 documents.

🔧 **AskUserQuestion**

- SC-01: when ops creates a COOK account, how should the empty cook profile be created? COOK design §7, the COOK-T-03 plan row and DESIGN.md §6.1 all say 'listen to user.created', and events run after commit. Only IAM design §5.5 and IAM-T-12 say 'in the same transaction'. (Listener after commit (Recommended), Same transaction)
- MOD-02 conflict: design §5.2 says a cook goes live once they have location, address, area, capacity and price (no menu). But COOK-TC-23 expects `activationMissing` to list price, capacity AND menu. Which wins? (Menu not required (Recommended), Menu required)

<details><summary>Result</summary>

```
Your questions have been answered: "SC-01: when ops creates a COOK account, how should the empty cook profile be created? COOK design §7, the COOK-T-03 plan row and DESIGN.md §6.1 all say 'listen to user.created', and events run after commit. Only IAM design §5.5 and IAM-T-12 say 'in the same transaction'."="Listener after commit (Recommended)", "MOD-02 conflict: design §5.2 says a cook goes live once they have location, address, area, capacity and price (no menu). But COOK-TC-23 expects `activationMissing` to list price, capacity AND menu. Which wins?"="Menu not required (Recommended)". You can now continue with these answers in mind.
```

</details>

🔧 **Bash** — List calendar, geo and money helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "^export function\|^export const" src/core/calendar.js src/core/geo.js src/core/money.js; sed -n '/export function cutoffAt/,/^}/p;/export function isAtOrAfterCutoff/,/^}/p;/export function mondayOf/,/^}/p' src/core/calendar.js; sed -n '/export function percentOf/,/^}/p;/export function distanceKm/,/^}/p' src/core/money.js src/core/geo.js; grep -n "Q-05" ../modules/DESIGN.md
```

<details><summary>Result</summary>

```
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
src/core/calendar.js:112:export function onOrNextWorkingDay(date) {
src/core/calendar.js:117:export function monthBounds(date) {
src/core/calendar.js:125:export function monthOf(date) {
src/core/calendar.js:131:export function nextMonthBounds(date) {
src/core/calendar.js:136:export function mondayOf(date) {
src/core/calendar.js:142:export function at(date, time) {
src/core/calendar.js:151:export function cutoffAt(date, cookingStartTime, minutesBefore) {
src/core/calendar.js:158:export function isAtOrAfterCutoff(cutoff, instant = now()) {
src/core/calendar.js:162:export const calendar = {
src/core/geo.js:14:export function haversineKm(a, b) {
src/core/geo.js:24:export function roundKm(km) {
src/core/geo.js:29:export function distanceKm(a, b) {
… (cut; 59 lines in full)
```

</details>

🔧 **Bash** — Check geo point format and today helper

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 1,36p src/core/geo.js; sed -n 20,30p src/core/calendar.js; grep -n "SETTINGS\|Q-14\|Q-11b\|Q-15\|Q-57\|D-09" ../modules/DESIGN.md | sed -n 1,12p
```

<details><summary>Result</summary>

```
// core/geo.js: straight-line distance (Q-01 interim default: "near" = haversine km
// from the kitchen, compared against sub.searchRadiusKm).

const EARTH_RADIUS_KM = 6371.0088; // mean Earth radius

function checkPoint(p, name) {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) throw new TypeError(`${name} needs numeric lat and lng`);
  if (p.lat < -90 || p.lat > 90 || p.lng < -180 || p.lng > 180) throw new RangeError(`${name} is out of range`);
}

const rad = (deg) => (deg * Math.PI) / 180;

/** Great-circle distance in km between { lat, lng } points. */
export function haversineKm(a, b) {
  checkPoint(a, 'a');
  checkPoint(b, 'b');
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Round km to one decimal place (for display and comparisons shown to users). */
export function roundKm(km) {
  return Math.round(km * 10) / 10;
… (cut; 54 lines in full)
```

</details>

**🤖 Claude:**

COOK-T-01 migration and COOK-T-02 settings.

🔧 **Write** `server/migrations/002_cook.sql` (65 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/migrations/002_cook.sql (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Edit** `server/seed/settings.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/seed/settings.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// Every setting key, with type, default, range and description (DESIGN.md Section 5).
2	// Each module adds its own keys here in its build slot; Ops edits them on OPS-S06.
3	// Keys are "<module>.<name>". Defaults that stand in for an open question are listed in
...
25	    description:
26	      'A login or sign-up code expires this many seconds after it is sent; a code used at the expiry time is refused (Until Q-36 is answered: phone + 6-digit OTP)',
27	  },
[your edit]
64	];
65	
66	export default SETTINGS;
```

</details>

**🤖 Claude:**

The core settings validator ignores `pattern` on string keys, so I'm adding that support so the deadline setting is checked.

🔧 **Edit** `server/src/core/settings.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/core/settings.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// core/settings.js: typed settings with cached reads and history (DESIGN.md Section 5).
2	//
3	// Each key is declared once with define() (the key list lives in server/seed/settings.js,
...
47	      return null;
48	    case 'string':
49	      if (typeof value !== 'string') return 'must be text';
[your edit]
51	      break;
52	    case 'time':
53	      try {
```

</details>

🔧 **Bash** — Find settings define doc comment

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n '/^ \* def:/p' src/core/settings.js
```

<details><summary>Result</summary>

```
 * def: { key, type, default, description, min?, max?, values? (enum / allowed list items) }
```

</details>

🔧 **Bash** — Document pattern option; view error code table

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -i '' 's| \* def: { key, type, default, description, min?, max?, values? (enum / allowed list items) }| * def: { key, type, default, description, min?, max?, values? (enum / allowed list items),\n *        pattern? (string: regular expression source the value must match) }|' src/core/settings.js && sed -n '/^ \* def:/,+1p' src/core/settings.js; grep -n "CODES = Object.freeze" -A 14 src/core/errors.js | tail -4
```

<details><summary>Result</summary>

```
 * def: { key, type, default, description, min?, max?, values? (enum / allowed list items),
 *        pattern? (string: regular expression source the value must match) }
15-  DIET_MISMATCH: 422,
16-  INTERNAL: 500,
17-});
18-
[This command modified 1 file you've previously read: src/core/settings.js. Call Read before editing.]
```

</details>

**🤖 Claude:**

Registering COOK's error code `CAPACITY_BELOW_COMMITTED` (409, design §5.4) in core, and adding the ORD stub that PLAN.md §4 calls for.

🔧 **Edit** `server/src/core/errors.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/core/errors.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// core/errors.js: shared error type, codes, a small validator and the Express error mapper.
2	// Error shape: { error: { code, message, details } } (DESIGN.md Section 4).
3	
...
13	  NOT_WORKING_DAY: 422,
14	  TRIAL_NOT_ELIGIBLE: 422,
15	  DIET_MISMATCH: 422,
[your edit]
17	  INTERNAL: 500,
18	});
19
```

</details>

🔧 **Write** `server/src/modules/ord/stub.js` (25 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord/stub.js (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

COOK repo.

🔧 **Write** `server/src/modules/cook/repo.js` (174 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/repo.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/cook/service.js` (493 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/service.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/rat/stub.js` (10 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/rat/stub.js (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

COOK-T-13 job, then routes and module registration.

🔧 **Write** `server/src/modules/cook/jobs.js` (32 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/jobs.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/cook/routes.js` (102 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/routes.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `server/src/modules/cook/index.js` (16 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/index.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Register COOK module, check rupee helper, run tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/index.js'
s=open(p).read()
s=s.replace("import iam from './iam/index.js';\n\nexport const modules = [iam];","import iam from './iam/index.js';\nimport cook from './cook/index.js';\n\nexport const modules = [iam, cook];")
open(p,'w').write(s)
EOF
sed -n '/export function rupeesToPaise/,/^}/p' src/core/money.js; npm test 2>&1 | grep -E "✖|ℹ (pass|fail)" | head
```

<details><summary>Result</summary>

```
export function rupeesToPaise(rupees) {
  if (!Number.isSafeInteger(rupees)) throw new TypeError(`Rupees must be a whole number, got ${rupees}`);
  return assertPaise(rupees * 100);
}
ℹ pass 60
ℹ fail 0
```

</details>

**🤖 Claude:**

Existing tests still pass. Next, COOK-T-14 seed and a `cook` factory in the harness.

🔧 **Write** `server/seed/cook.js` (73 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/seed/cook.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Add cook seed step and cook factory to harness

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='seed/index.js'
s=open(p).read()
s=s.replace("  { name: 'iam', run: seedIam },\n];","  { name: 'iam', run: seedIam },\n  { name: 'cook', run: seedCook },\n];")
s=s.replace("import { seedIam } from './iam.js';","import { seedIam } from './iam.js';\nimport { seedCook } from './cook.js';")
open(p,'w').write(s)

p='test/harness.js'
s=open(p).read()
s=s.replace("""import { toUserDto } from '../src/modules/iam/service.js';
""","""import { toUserDto } from '../src/modules/iam/service.js';
import * as cookRepo from '../src/modules/cook/repo.js';
import { ensureProfile } from '../src/modules/cook/service.js';
""")
s=s.replace("""  return toUserDto(iamRepo.userById(id));
});""","""  return toUserDto(iamRepo.userById(id));
});

// COOK: a COOK user with a complete, ACTIVE profile (like cook1 in COOK test-cases.md).
// overrides: { user overrides…, cookingStartTime = '09:00', priceRupees = 120, mealsPerDay = 10,
//   lat = 18.5204, lng = 73.8567, areaName, kitchenAddress, capabilities = [], complete = true }
// Returns the user DTO plus { cookId }. With complete: false only the empty INACTIVE profile is made.
factories.define('cook', (o, { seq }) => {
  const user = factories.build('user', { ...o, role: 'COOK' });
  ensureProfile(user.id);
  if (o.complete === false) return { ...user, cookId: user.id };
  tx.immediate((conn) => {
    const at = nowIso();
    const p = cookRepo.profileOf(user.id, conn);
    cookRepo.updateProfile(
… (cut; 53 lines in full)
```

<details><summary>Result</summary>

```
11:// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
172:factories.define('user', (o, { seq }) => {
194:factories.define('cook', (o, { seq }) => {
```

</details>

**🤖 Claude:**

Tagging `guard()` middleware with its roles, so COOK-TC-10 can list every OPS route that writes data:

🔧 **Bash** — Expose guard roles on middleware for route audits

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/core/auth.js'
s=open(p).read()
old="""  return function guardMiddleware(req, res, next) {
    if (!req.user) return next(new AppError('UNAUTHENTICATED', 401));
    if (!roles.includes(req.user.role)) return next(new AppError('FORBIDDEN', 403));
    next();
  };
}"""
new="""  function guardMiddleware(req, res, next) {
    if (!req.user) return next(new AppError('UNAUTHENTICATED', 401));
    if (!roles.includes(req.user.role)) return next(new AppError('FORBIDDEN', 403));
    next();
  }
  guardMiddleware.roles = Object.freeze([...roles]); // lets tests list routes by role (COOK-TC-10)
  return guardMiddleware;
}"""
assert old in s
s=s.replace(old,new)
open(p,'w').write(s)
EOF
echo ok
```

<details><summary>Result</summary>

```
ok
```

</details>

**🤖 Claude:**

Now the COOK test file, one test per COOK-TC in order.

🔧 **Write** `server/src/modules/cook/cook.test.js` (409 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/cook.test.js (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

Simplifying a convoluted line in COOK-TC-02, and switching IAM-TC-10 from skipped to a real test now that COOK exists:

🔧 **Bash** — Fix test lines and run the full suite

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/cook/cook.test.js'
s=open(p).read()
s=s.replace("""{ token: cook1Token, body: { days: DAYS.map((d) => ({ ...d, date: d.date.replace('2026-12-2', '2026-12-2') })).slice(0, 0) } });""","""{ token: cook1Token, body: { days: [] } });""")
open(p,'w').write(s)
p='src/modules/iam/iam.test.js'
s=open(p).read()
old="""test('IAM-TC-10 Cook account is linked to a cook profile', { skip: 'cook_profile is created by COOK-T-03 (slot 2); user.created is checked in IAM-TC-23' }, () => {});"""
new="""test('IAM-TC-10 Cook account is linked to a cook profile', async () => {
  const r = await createStaff(await opsToken(), 'COOK', '+919800000188', 'Linked Cook');
  assert.equal(r.status, 201);
  // COOK-T-03 makes the profile from user.created, after commit.
  const p = db().prepare('SELECT * FROM cook_profile WHERE user_id = ?').get(r.body.id);
  assert.ok(p, 'a profile row exists for the user');
  assert.equal(p.display_name, 'Linked Cook');
  assert.equal(p.status, 'INACTIVE');
});"""
assert old in s
s=s.replace(old,new)
open(p,'w').write(s)
EOF
npm test 2>&1 | grep -E "✖|COOK|IAM-TC-10|ℹ (tests|pass|fail|skipped)|Error|expected|actual" | head -60
```

<details><summary>Result</summary>

```
✔ COOK-TC-01 Cook publishes weekly menu; subscriber sees it (22.773126ms)
✔ COOK-TC-02 Unpublished menu is not visible (8.952394ms)
✔ COOK-TC-03 Invalid capacity refused (13.476053ms)
✔ COOK-TC-04 Valid capacity saved (9.476171ms)
✔ COOK-TC-05 Lowering below committed meals refused with count (16.599975ms)
✔ COOK-TC-06 Lowering to exactly the committed peak allowed (10.105374ms)
✔ COOK-TC-07 Price change keeps history (13.745885ms)
﹣ COOK-TC-08 Existing subscription keeps its price (0.282872ms) # Needs subscriptions with a price snapshot (SUB, slot 3)
✔ COOK-TC-09 Ops cannot change a cook's price (7.467655ms)
✔ COOK-TC-10 No ops route edits price, menu or capacity (1.756562ms)
✔ COOK-TC-11 Commission added on top of cook price (0.423634ms)
✔ COOK-TC-12 Subscriber sees meal price, not cook price (7.115042ms)
✔ COOK-TC-13 Cut-off is start time − 15 min (1.192152ms)
✔ COOK-TC-14 Dish edit before cut-off allowed (15.664695ms)
✔ COOK-TC-15 Dish edit at or after cut-off refused (21.301409ms)
✔ COOK-TC-16 Capacity 0 allowed (8.187715ms)
✔ COOK-TC-17 Capacity 0 with commitments refused (7.338918ms)
✔ COOK-TC-18 Menu has Monday–Friday only (6.24873ms)
✔ COOK-TC-19 Cooking start time outside range refused (8.906393ms)
✔ COOK-TC-20 Kitchen location stored for search (4.854974ms)
✔ COOK-TC-21 joinedAt set once (10.772474ms)
✔ COOK-TC-22 Diet capabilities only from fixed list (9.64308ms)
✔ COOK-TC-23 Activation shows what is missing (28.264105ms)
✔ COOK-TC-24 Cook cannot edit another cook's menu (10.590966ms)
✔ COOK-TC-25 Subscriber sees area and distance only (1.7635ms)
… (cut; 33 lines in full)
```

</details>

**🤖 Claude:**

All green: 87 passing, 3 skipped. Next, checking the seed on a scratch database and that the scheduler actually picks up `menuDeadline` from the setting.

🔧 **Bash** — Seed scratch DB, list cooks, check job schedule

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && export DABBA_DB=/private/tmp/claude-501/s/823279619686/scratchpad/cook.sqlite && npm run -s seed:reset 2>&1 | grep seed && npm run -s seed 2>&1 | grep "seed cook" && node --input-type=module -e "
import { openDb } from './src/core/db.js';
const c = openDb(process.env.DABBA_DB);
console.log(c.prepare(\"select p.user_id, p.display_name, p.area_name, p.status, (select count(*) from weekly_menu w where w.cook_id=p.user_id and status='PUBLISHED') menus from cook_profile p\").all());
" && node --input-type=module -e "
import { bootstrap } from './src/bootstrap.js';
import { useFakeClock } from './src/core/clock.js';
import { dueOccurrences } from './src/core/jobs.js';
import { menuDeadlineJob } from './src/modules/cook/jobs.js';
useFakeClock('2026-12-18 18:00'); bootstrap();
console.log(dueOccurrences(menuDeadlineJob).map(o => o.runKey + ' ' + o.scheduledAt.toISOString()));
"; rm -f $DABBA_DB*
```

<details><summary>Result</summary>

```
seed settings: 6 default(s) written
seed iam: 17 user(s) added (ops login: +919800000001)
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
[
  [Object: null prototype] {
    user_id: 3,
    display_name: 'Kamala Cook',
    area_name: 'Kothrud',
    status: 'ACTIVE',
    menus: 2
  },
  [Object: null prototype] {
    user_id: 4,
    display_name: 'Meena Cook',
    area_name: 'Baner',
    status: 'ACTIVE',
    menus: 2
  },
  [Object: null prototype] {
    user_id: 5,
    display_name: 'Sunita Cook',
    area_name: 'Viman Nagar',
    status: 'ACTIVE',
    menus: 2
… (cut; 31 lines in full)
```

</details>

**🤖 Claude:**

Seed works and re-running it adds no duplicates. The job is due Friday 18:00 IST (12:30 UTC). Now the screens. Design §11 names Leaflet with OpenStreetMap for the map pin, so I'm installing it.

🔧 **Bash** — Install Leaflet map packages and view cook routes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && npm install leaflet@^1.9 react-leaflet@^5 2>&1 | tail -3; grep -n "leaflet" package.json; cat src/cook/routes.jsx
```

<details><summary>Result</summary>

```
  npm audit fix --force

Run `npm audit` for details.
14:    "leaflet": "^1.9.4",
17:    "react-leaflet": "^5.0.0",
// /cook route area. Each module adds its screens here in its build slot.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';

function Home() {
  return (
    <section>
      <h1>Cook</h1>
      <p className="muted">Screens for this app are added module by module.</p>
    </section>
  );
}

export const cookRoutes = (
  <Route
    path="/cook"
    element={
      <RequireArea area="cook">
        <AreaLayout title="Cook" />
… (cut; 31 lines in full)
```

</details>

**🤖 Claude:**

Writing the cook screens (S01 to S05) and the ops cooks list (S07).

🔧 **Write** `web/src/cook/week.js` (15 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/week.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/useCookProfile.js` (20 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/useCookProfile.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/SetupChecklist.jsx` (65 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/SetupChecklist.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/MapPin.jsx` (34 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/MapPin.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/ProfilePage.jsx` (132 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/ProfilePage.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/MenuPage.jsx` (156 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/MenuPage.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/CapacityPage.jsx` (105 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/CapacityPage.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/PricePage.jsx` (102 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/PricePage.jsx (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/cook/routes.jsx` (34 lines)

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/cook/routes.jsx has been updated successfully. (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Write** `web/src/ops/cooks/CooksList.jsx` (122 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/ops/cooks/CooksList.jsx (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

The "can this week be edited" logic in `MenuPage` is muddled, so I'm simplifying it. A draft can be saved whole while its week has not started. Otherwise each unlocked day is saved on its own.

🔧 **Bash** — Simplify menu edit logic, add styles and ops route, build web

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web" && python3 - <<'EOF'
p='src/cook/MenuPage.jsx'
s=open(p).read()
s=s.replace("""  const pastWeek = weekStart < thisWeek;
  const editable = !pastWeek && (published || weekStart >= profile.menus.nextWeek.weekStart || !locked.size);
""","""  const pastWeek = weekStart < thisWeek;
  // A draft is saved whole until its week starts (the server refuses a week in the past);
  // after publishing, or once the week is under way, each unlocked day is saved on its own.
  const wholeWeek = !published && !pastWeek && (weekStart > thisWeek || !locked.size);
  const perDay = !pastWeek && !wholeWeek && Boolean(menu.id);
  const editable = wholeWeek || perDay;
""")
s=s.replace("{published && !isLocked && (","{perDay && !isLocked && (")
s=s.replace("{!published && editable && (","{wholeWeek && (")
open(p,'w').write(s)
EOF
cat >> src/styles.css <<'EOF'

/* Cook screens (COOK-S01 – S05) */
.narrow-wide { max-width: 640px; }
ul.checklist { list-style: none; padding: 0; margin: 0.5rem 0 0; display: flex; flex-direction: column; gap: 0.4rem; }
ul.checklist li.done { color: var(--muted); }
fieldset.field { border: 0; padding: 0; margin: 0; }
.map { border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.map p { margin: 0.4rem 0.6rem; }
h2 { font-size: 1.15rem; margin: 1.25rem 0 0.5rem; }
EOF
python3 - <<'EOF'
p='src/ops/routes.jsx'
s=open(p).read()
… (cut; 36 lines in full)
```

<details><summary>Result</summary>

```
9:import { CooksList } from './cooks/CooksList.jsx';
22:  { to: '/ops/cooks', label: 'Cooks' }, // COOK-S07 (OPS and FINANCE)
38:    <Route path="cooks" element={<CooksList />} />
rendering chunks...
✓ built in 1.91s
ℹ pass 2
ℹ fail 0
```

</details>

**🤖 Claude:**

The web build passes. Now updating the documents to match your two decisions.

🔧 **Bash** — Find document lines to update

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && grep -n "same transaction" MOD-01-identity-accounts/*.md MOD-02-cook-profile-menu/*.md; grep -n "COOK-TC-23" MOD-02-cook-profile-menu/test-cases.md; grep -n "### 5.2" -A 2 MOD-02-cook-profile-menu/design.md
```

<details><summary>Result</summary>

```
MOD-01-identity-accounts/design.md:118:`POST /admin/users` (OPS only) with `{ role, name, phone }`. Role must be `COOK`, `RIDER`, `OPS` or `FINANCE`. For `COOK`, MOD-02 creates an empty `cook_profile` in the same transaction (status `INACTIVE` until the cook completes it).
MOD-01-identity-accounts/design.md:166:| IAM-SEC-05 | Session expiry; deactivation ends all sessions in the same transaction |
MOD-01-identity-accounts/plan.md:47:| IAM-T-12 | `POST /admin/users` (OPS): roles COOK, RIDER, OPS, FINANCE only; publish `user.created` so MOD-02 can create an empty `cook_profile` in the same transaction (COOK-T-03 listens) | `routes.js`, `service.js` | IAM-WF-02, Q-37 default | IAM-T-07 |
MOD-01-identity-accounts/tasks.md:33:- [x] **IAM-T-12** `POST /admin/users` (OPS): roles COOK, RIDER, OPS, FINANCE only; publish `user.created` so MOD-02 can create an empty `cook_profile` in the same transaction (COOK-T-03 listens) — needs IAM-T-07
58:| COOK-TC-23 | Activation shows what is missing | design Section 6 (`activationMissing`) | API | P2 | New cook, no price or menu | `GET /cook/profile` | `activationMissing` lists price, capacity, menu |
118:### 5.2 Profile and activation (COOK-WF-01)
119-A cook profile becomes `ACTIVE` automatically when it has: lat/lng, kitchen address, area name, a capacity version, a price version. Until then it does not appear in search. Ops can set it `INACTIVE` (shown as "Hidden from search"); existing meals are unaffected.
120-
```

</details>

🔧 **Bash** — Update IAM and COOK documents per the two decisions

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s, (p,a[:50])
        s=s.replace(a,b)
    open(p,'w').write(s)

edit('MOD-01-identity-accounts/design.md',[(
"For `COOK`, MOD-02 creates an empty `cook_profile` in the same transaction (status `INACTIVE` until the cook completes it).",
"For `COOK`, MOD-02 listens to `user.created` (published after commit, DESIGN.md 6.1) and creates an empty `cook_profile` (status `INACTIVE` until the cook completes it). The listener does nothing if the profile exists; if it did not run, the profile is created the first time the cook opens it. (Decided 2026-12-16, resolving review finding SC-01.)")])
edit('MOD-01-identity-accounts/plan.md',[(
"publish `user.created` so MOD-02 can create an empty `cook_profile` in the same transaction (COOK-T-03 listens)",
"publish `user.created` after commit; MOD-02 (COOK-T-03) listens and creates the empty `cook_profile`")])
edit('MOD-01-identity-accounts/tasks.md',[(
"publish `user.created` so MOD-02 can create an empty `cook_profile` in the same transaction (COOK-T-03 listens)",
"publish `user.created` after commit; MOD-02 (COOK-T-03) listens and creates the empty `cook_profile`")])
edit('MOD-02-cook-profile-menu/design.md',[(
"Ops can set it `INACTIVE` (shown as \"Hidden from search\"); existing meals are unaffected.",
"Ops can set it `INACTIVE` (shown as \"Hidden from search\"); existing meals are unaffected.\nA published menu is **not** an activation requirement: `activationMissing` lists only the five items above, and the setup checklist (COOK-S01) shows next week's menu as a separate step. (Decided 2026-12-16.)")])
edit('MOD-02-cook-profile-menu/test-cases.md',[(
"| New cook, no price or menu | `GET /cook/profile` | `activationMissing` lists price, capacity, menu |",
"| New cook, no price or menu | `GET /cook/profile` | `activationMissing` lists location, kitchen address, area name, capacity, price; the menu is shown as a separate setup step, not an activation item (design 5.2, decided 2026-12-16) |")])
EOF
echo done
```

<details><summary>Result</summary>

```
done
```

</details>

**🤖 Claude:**

Ticking the COOK tasks and updating the tracker.

🔧 **Bash** — Tick COOK tasks, update tracker, final test run

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
p='MOD-02-cook-profile-menu/tasks.md'
s=open(p).read()
for n in range(1,18):
    s=s.replace(f"- [ ] **COOK-T-{n:02d}**", f"- [x] **COOK-T-{n:02d}**")
for n in [1,2,3,5]:
    s=s.replace(f"- [ ] **COOK-AC-{n:02d}**", f"- [x] **COOK-AC-{n:02d}**")
s=s.replace("- [ ] **Extra**","- [x] **Extra**")
s=s.replace("- [ ] All COOK-AC tests pass.","- [x] All COOK-AC tests pass (COOK-AC-03 on the stub fixture; COOK-AC-04's subscription part waits for SUB).")
s=s.replace("| Status | Not started |","| Status | Slot 2 built (17 / 17); COOK-AC-04 snapshot check (COOK-TC-08) waits for SUB, COOK-AC-03 re-runs on real meals after ORD-T-05 |")
open(p,'w').write(s)

p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slot 0 (Core) and slot 1 (IAM, except IAM-T-19 for slot 8) done; slot 2 next |","| Status | Slots 0–2 done (IAM-T-19 waits for slot 8); slot 3 next |")
s=s.replace("| 2 | MOD-02 COOK | [tasks](MOD-02-cook-profile-menu/tasks.md) | 17 | 8 | 0 / 17 |","| 2 | MOD-02 COOK | [tasks](MOD-02-cook-profile-menu/tasks.md) | 17 | 8 | 17 / 17 |")
s=s.replace("| **34 / 215** |","| **51 / 215** |")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 2, COOK):**

- Cook profile: created by the `user.created` listener after commit (decided 2026-12-16, review SC-01); `ensureProfile()` also makes it on the cook's first visit if the listener did not run. IAM design 5.5 and IAM-T-12 reworded.
- Activation needs location, address, area, capacity, price, not a menu (decided 2026-12-16); COOK-TC-23 reworded. Auto-activation happens only when a write completes the profile, so a cook hidden by ops stays hidden.
- Stubs live in `server/src/modules/ord/stub.js` (`maxCommittedFrom`, tests override with `setStub`) and `server/src/modules/rat/stub.js` (rating "New", added here rather than in SUB-T-05 because the cook page shows it).
- Core: `CAPACITY_BELOW_COMMITTED` (409) added to `core/errors.js`; settings accept `pattern` for string keys; `guard()` middleware carries `.roles` (route audit in COOK-TC-10).
- Harness: `cook` factory (complete, ACTIVE profile; `complete: false` for an empty one). IAM-TC-10 now runs.
- Web: `leaflet` and `react-leaflet` added for the kitchen map pin (COOK design 11).

## 3. Stubs to Remove""")
open(p,'w').write(s)
EOF
grep -n "MOD-02\|Total" TASKS.md | head -3; cd ../server && npm test 2>&1 | grep -E "ℹ (tests|pass|fail|skipped)"
```

<details><summary>Result</summary>

```
17:| 2 | MOD-02 COOK | [tasks](MOD-02-cook-profile-menu/tasks.md) | 17 | 8 | 17 / 17 |
29:| | **Total** | | **215** | **110** | **51 / 215** |
ℹ tests 90
ℹ pass 87
ℹ fail 0
ℹ skipped 3
```

</details>

**🤖 Claude:**

## MOD-02 COOK — build report

**Built:** COOK-T-01 to T-17 · **Pulled forward:** none · **Left for later:** no tasks. Two checks need later modules:
- COOK-TC-08, "an existing subscription keeps its price", needs subscriptions (slot 3).
- COOK-AC-03 passes against a stand-in for meals for now. It must run again on real meals once ORD-T-05 is built.

**Tests:** 87 passing, 0 failing, 3 skipped, 90 in total (`npm test`). Skipped: COOK-TC-08 (slot 3), COOK-TC-26 (web test) and IAM-TC-07 (slot 8). IAM-TC-10 now runs, because COOK exists. The web app builds.
**AC coverage:** all 5 COOK ACs have a passing test. AC-03 uses the stand-in for meals; AC-04's subscription part waits for slot 3.

Your two decisions are in the code and the documents:
- **The cook profile is created by a listener after commit.** IAM design §5.5 and IAM-T-12 are reworded to match.
- **A menu is not needed to go live.** COOK design §5.2 and COOK-TC-23 are updated.

### Files
- [migrations/002_cook.sql](server/migrations/002_cook.sql): the six COOK tables. The capacity and price history tables cannot be updated or deleted.
- `src/modules/cook/`: [repo.js](server/src/modules/cook/repo.js), [service.js](server/src/modules/cook/service.js) (every read function in design §5.1, plus automatic activation), [routes.js](server/src/modules/cook/routes.js), [jobs.js](server/src/modules/cook/jobs.js) (the Friday menu-deadline job), [index.js](server/src/modules/cook/index.js) and [cook.test.js](server/src/modules/cook/cook.test.js).
- [src/modules/ord/stub.js](server/src/modules/ord/stub.js): the `maxCommittedFrom` stub from PLAN.md §4. Tests can make it report committed meals.
- [src/modules/rat/stub.js](server/src/modules/rat/stub.js): the rating stub that returns "New". The plan adds it in slot 3, but the cook page already needs it.
- Core changes:
  - New error code `CAPACITY_BELOW_COMMITTED` (409).
  - String settings can carry a `pattern` that values must match.
  - `guard()` exposes its roles, so a test can list every route ops can write to.
- Seed: [seed/cook.js](server/seed/cook.js) sets up 3 cooks in Pune with location, price, capacity, diets and published menus for this and next week. Checked on a scratch database; running it again adds nothing.
- Harness: a `cook` factory.
- Web:
  - `web/src/cook/`: setup checklist, kitchen profile with a map pin, weekly menu, meals a day, and price.
  - `web/src/ops/cooks/CooksList.jsx`: the ops cooks list.
  - New packages `leaflet` and `react-leaflet`. npm reported audit warnings while installing them; I did not run `npm audit fix`.
- Documents: the IAM design, plan and tasks; the COOK design and test cases; and the tick-boxes in `tasks.md` and `modules/TASKS.md` (COOK 17 / 17, 51 / 215 overall).

### Settings added
| Key | Default | For |
|---|---|---|
| `cook.defaultCookingStartTime` | `09:00` | Q-11b |
| `cook.menuPublishDeadline` | `FRI 18:00` | Q-14 |
| `cook.dietCapabilityCodes` | JAIN, VEG, NO_PEANUT … NO_EGG | Q-05 |
| `fin.commissionPercent` | 10 | D-09 (10% added on top of the cook's price) |

### Things the documents did not settle
- **A new capacity cannot start in the past** (400). Marked `// Analyst proposal` in `service.js`. Suggested Q-64: "Can a cook back-date a capacity change?"
- **`PUT /cook/profile` changes only the fields sent.** COOK-TC-19 sends only the start time, so a full replace would refuse it.
- **Distance on the cook page:** the design doesn't say what the distance is measured from. It is measured from an optional `?lat=&lng=` point, which SUB will pass in slot 3. Without the point, `distanceKm` is null.
- **Hidden or not-yet-live cooks:** their cook page still opens for subscribers, because no document says otherwise. Suggested Q-65: "Can subscribers open the page of a cook hidden from search?"
- **Deactivated accounts are left out of `activeCooks()`**, marked "Derived" from IAM-WF-05. Their `cook_profile` status itself does not change; moving their meals is MOD-07's job.
- **Editing the current week:** "a Monday not in the past" is read literally. Once the week's Monday has passed, its menu can only be changed one day at a time, and only before each day's cut-off.
- **Two error codes I chose:** publishing with fewer than 5 days filled gives 409 `INVALID_STATE` with `missingDates`. Changing a locked day through a whole-week save gives 409 `AFTER_CUTOFF`.
- Q-62 and Q-63 from the IAM review are still suggestions. Neither has been added to `MODULES.md` §5.2.

### Not automated
- COOK-TC-26: menu text cannot run as script (relies on React's escaping; web test).
- None of the cook and ops screens have been opened in a browser. The map pin also needs internet access to load OpenStreetMap tiles.

Nothing is committed. Next I suggest running `spec-conformance-review` on MOD-02.

---

### 👤 User · 23:01

`/spec-conformance-review mod-2`

_(skill instructions loaded)_

**🤖 Claude:**

Scope: MOD-02 COOK, tasks COOK-T-01 to T-17 (all in slot 2). COOK-TC-08 needs SUB in slot 3. COOK-AC-03 runs against real meals only after ORD-T-05.

I'm collecting line references, running the tests, and probing two suspected gaps: a live cook who clears their location, and a cook who moves their start time after the cut-off.

🔧 **Bash** — Gather COOK code line references

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "export function\|publish(\|throw fail\|Analyst\|Derived\|START_TIME\|isLocked(\|checkNotPast\|setStatus" src/modules/cook/service.js | head -70; grep -n "r\.\(get\|put\|post\|patch\)" src/modules/cook/routes.js; grep -rn "new Date(\|Date.now(" src/modules/cook
```

🔧 **Bash** — Run tests and probe suspected COOK gaps

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat > /private/tmp/claude-501/s/823279619686/scratchpad/probe.test.mjs <<'EOF'
import { test } from 'node:test';
const S = '/Users/coditas/Desktop/AI Assignment/Assignment 1/server';
const { setupTest, startHttp, factories, login } = await import(`${S}/test/harness.js`);
const service = await import(`${S}/src/modules/cook/service.js`);
const t = setupTest({ now: '2026-12-16 10:00' });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;
test('probe', async () => {
  // A: live cook clears location
  const c = factories.build('cook');
  const tok = (await login(http, c)).token;
  const r = await http.put(api('/cook/profile'), { token: tok, body: { lat: null, lng: null, kitchenAddress: null } });
  console.log('A status after clearing:', r.status, r.body.status, 'missing:', r.body.activationMissing.join(','));
  console.log('A in activeCooks:', service.activeCooks().some((x) => x.cookId === c.id));
  // B: move start time after the cut-off has passed
  const d = factories.build('cook', { cookingStartTime: '09:00' });
  const dt = (await login(http, d)).token;
  const days = ['2026-12-21','2026-12-22','2026-12-23','2026-12-24','2026-12-25'].map((date) => ({ date, dishName: 'x' }));
  await http.put(api('/cook/menus/2026-12-21'), { token: dt, body: { days } });
  await http.post(api('/cook/menus/2026-12-21/publish'), { token: dt });
  t.clock.set('2026-12-21 08:50');
  const p1 = await http.patch(api('/cook/menus/2026-12-21/days/2026-12-21'), { token: dt, body: { dishName: 'late' } });
  const s = await http.put(api('/cook/profile'), { token: dt, body: { cookingStartTime: '11:00' } });
  const p2 = await http.patch(api('/cook/menus/2026-12-21/days/2026-12-21'), { token: dt, body: { dishName: 'late' } });
  console.log('B before:', p1.status, 'start change:', s.status, 'after:', p2.status, 'cutoff now', service.cutoffAt(d.id, '2026-12-21').toISOString());
  // C: events published?
  const bus = await import(`${S}/src/core/bus.js`);
  const seen = []; bus.on('*', (e) => seen.push(e.type));
  t.clock.set('2026-12-16 10:00');
… (cut; 36 lines in full)
```

<details><summary>Result</summary>

```
21:export const START_TIME_MIN = '06:00';
22:export const START_TIME_MAX = '11:00';
35:export function ensureProfile(cookId, conn) {
49:export function onUserCreated(event) {
56:  if (!p) throw fail('NOT_FOUND', 'Cook profile not found');
64:export function activationMissing(cookId, conn) {
86:      repo.setStatus(cookId, 'ACTIVE', nowIso(), conn);
96:export function capacityOn(cookId, date) {
101:export function priceSplit(cookPricePaise) {
107:export function currentPrice(cookId) {
113:export function cutoffAt(cookId, date, conn) {
115:  if (!p) throw fail('NOT_FOUND', 'Cook profile not found', { cookId });
120:export function capabilitiesFor(need) {
127:export function dietMatches(cookId, needs = []) {
133:export function menuFor(cookId, weekStart) {
140: * left out (Derived: IAM-WF-05, a deactivated user can no longer use Dabba).
142:export function activeCooks() {
199:export function getProfile(cookId) {
219:export function updateProfile(cookId, body) {
220:  if (body.cookingStartTime !== undefined && (body.cookingStartTime < START_TIME_MIN || body.cookingStartTime > START_TIME_MAX)) {
221:    throw bad('cookingStartTime', `must be between ${START_TIME_MIN} and ${START_TIME_MAX}`);
248:export function setCapabilities(cookId, codes) {
264:function checkNotPast(weekStart) {
271:function isLocked(cookId, date, conn) {
279:export function getMenu(cookId, weekStart) {
… (cut; 68 lines in full)
```

</details>

<details><summary>Result</summary>

```
ℹ tests 90
ℹ pass 87
ℹ fail 0
ℹ skipped 3
A status after clearing: 200 ACTIVE missing: LOCATION,KITCHEN_ADDRESS
A in activeCooks: true
B before: 409 start change: 200 after: 200 cutoff now 2026-12-21T05:15:00.000Z
C events: cook.priceChanged,cook.capacityChanged
```

</details>

**🤖 Claude:**

Both suspected gaps are confirmed by the probe:
- **A:** a live cook can clear their location and stays live and in `activeCooks()`.
- **B:** after a day's cut-off, moving the start time from 09:00 to 11:00 reopens that day's dish.

The capacity and price events do fire; no test checks them.

# Spec Conformance Review — MOD-02 COOK

**Scope:** MOD-02 COOK, tasks COOK-T-01 to T-17. COOK-TC-08 (price snapshot) needs SUB in slot 3. COOK-AC-03 runs against the `ord.maxCommittedFrom` stub until ORD-T-05.
**Verdict:** Does not conform yet. A live cook who clears their location stays visible to search (SC-01), and a change of start time can undo a passed cut-off (SC-02). Everything else matches the documents.
**Tests:** 87 passing, 0 failing, 3 skipped, 90 in total. All COOK-TC tests pass except TC-08 (slot 3) and TC-26 (web test), which are skipped. · **ACs:** 5 of 5 met for this slot. AC-03 uses the stub; AC-04's snapshot part waits for slot 3.
**Findings:** 0 Critical · 2 High · 3 Medium · 1 Low (grouped)

## Traceability matrix

| Item | Status | Code | Test |
|---|---|---|---|
| COOK-AC-01 publish menu; subscriber sees it | Met | `service.js:292`, `:324`, `:435` | TC-01, TC-02 ✅ |
| COOK-AC-02 bad capacity refused | Met | `routes.js:77` (int 0–200) | TC-03, TC-04 ✅ |
| COOK-AC-03 lowering below committed refused | Met (stub fixture) | `service.js:367–386` | TC-05, TC-06, TC-17 ✅ |
| COOK-AC-04 price history kept | Met; snapshot part N/A (slot 3) | `service.js:403`, append-only `price_version` | TC-07, TC-27 ✅ · TC-08 skipped |
| COOK-AC-05 ops cannot change price | Met | `routes.js:81` guard COOK only | TC-09, TC-10 ✅ |
| COOK-RL-01 only the cook sets price | Met | `routes.js:81` | TC-09, TC-10 ✅ |
| COOK-RL-02 capacity is the upper limit | Met for COOK's part (`capacityOn`); enforced by ORD later | `service.js:96` | TC-16 ✅ |
| COOK-RL-03 / D-12 price change keeps history; paid months not repriced | Met (history); snapshot N/A (SUB) | `service.js:403` | TC-07 ✅ |
| COOK-EC-01 capacity below commitments | Met | `service.js:373–380` | TC-05, TC-17 ✅ |
| COOK-EC-02 no menu published | Met: `published:false`, plus the `menu.missing` job | `service.js:435`, `jobs.js` | TC-02, extra ✅ |
| COOK-EC-03 capacity 0 | Met | `routes.js` min 0 | TC-16, TC-17 ✅ |
| COOK-EC-04 price change with paid subscribers | N/A (SUB snapshot, slot 3) | — | TC-08 skipped |
| COOK-WF-01 profile, location, joinedAt | Met | `service.js:219`, `repo.js updateProfile` | TC-19, 20, 21 ✅ |
| Design 5.2 automatic activation | **Partial (SC-01)** | `service.js:76–90` | TC-23 ✅ (becoming complete only) |
| COOK-WF-02 / design 5.3 menu draft, publish, cut-off | Met; **gap SC-02** | `service.js:292–350` | TC-14, 15, 18, extra ✅ |
| COOK-WF-03 capacity | Met | `service.js:367` | TC-03 to 06 ✅ |
| COOK-WF-04 / D-08 / D-09 price per meal, 10% on top | Met | `service.js:101–110` | TC-11, TC-12 ✅ |
| D-10 cut-off = start time − setting | Met; **SC-02** | `service.js:113` | TC-13 ✅ |
| D-16 Mon–Fri only | Met | `service.js` `weekDates` | TC-18 ✅ |
| COOK-SEC-01 cook acts only on own records | Met (`req.user.id` only) | `routes.js:63–82` | TC-24 ✅ |
| COOK-SEC-02 who and when on price and capacity | Met (append-only, `created_by`) | `002_cook.sql` | TC-27 ✅ |
| COOK-SEC-03 / Q-57 subscribers see area and distance only | Met | `service.js:417` | TC-25 ✅ |
| COOK-SEC-04 menu text limits and escaping | Met (limits); escaping is a web test | `routes.js`, `002_cook.sql` CHECKs | TC-26 skipped |
| COOK-SEC-05 bank details | N/A (MOD-13) | — | — |
| Settings: `cook.defaultCookingStartTime`, `cook.menuPublishDeadline`, `cook.dietCapabilityCodes`, `fin.commissionPercent`, `cutoff.minutesBeforeCooking` | Met; behaviour when changed is untested (SC-03) | `seed/settings.js`, read with `settings.get` at call time | defaults only |
| Data model §4 | Met (adds length CHECKs and a status index) | `002_cook.sql` | migration runs |
| Read functions §5.1: `capacityOn`, `currentPrice`, `cutoffAt`, `dietMatches`, `menuFor`, `activeCooks` | Met | `service.js:96–155` | TC-11, 13, 16, 22, 23 ✅ |
| All 15 endpoints in §6 | Met (roles match the table) | `routes.js:63–99` | across TC-01 to 25 ✅ |
| `user.created` listener | Met | `index.js`, `service.js:49` | TC-23, IAM-TC-10 ✅ |
| Events `cook.capacityChanged`, `cook.priceChanged` | Met, untested (SC-03) | `service.js:382`, `:407` | — |
| Job `menuDeadline` and `menu.missing` | Met; the schedule itself is untested | `jobs.js` | extra ✅ |

Cross-cutting checks found nothing:
- **Time:** no use of `new Date()` or `Date.now()` in the module.
- **Money:** integer paise only, and the split goes through `percentOf`.
- **Transactions:** the capacity check runs inside `BEGIN IMMEDIATE`.
- **Append-only:** triggers are on both history tables.
- **Ownership:** cook id is never taken from the path.

## Findings

### SC-01 · High · Confirmed · Partial · A live cook can clear their location and stay in search
- **Document:** `MOD-02…/design.md` §5.2: "becomes `ACTIVE` automatically when it has: lat/lng, kitchen address, area name, a capacity version, a price version. **Until then it does not appear in search.**"
- **Code:** `service.js:76–90` only ever moves a cook from INACTIVE to ACTIVE. `activeCooks()` (`service.js:142`) filters only on status.
- **Problem:** A live cook sends `PUT /cook/profile {lat:null, lng:null, kitchenAddress:null}` and gets 200. They stay `ACTIVE` with `activationMissing: [LOCATION, KITCHEN_ADDRESS]`, and `activeCooks()` still returns them with null lat/lng. SUB search and BKP backup would then call `geo.distanceKm` on a null point, which throws.
- **Fix:** Pick one:
  - In `withActivation`, set the cook back to `INACTIVE` when a write makes the profile incomplete.
  - Or refuse to clear lat/lng, address or area once they are set (400).

  Either way, `activeCooks()` should also skip profiles that are not complete. Add a test.

### SC-02 · High · Confirmed · Missing (document gap) · A start-time change can reopen a day whose cut-off has passed
- **Document:** D-10 and design §3 Q-14: "A day can be edited until that day's cut-off". Design §3 Q-11b lets the cook set their start time, but **no document says when a new start time takes effect**.
- **Code:** `service.js:219` applies `cookingStartTime` at once. `cutoffAt` (`service.js:113`) reads the current value.
- **Problem:** Monday 2026-12-21 at 08:50, start time 09:00. `PATCH …/days/2026-12-21` returns 409. The cook then saves `cookingStartTime: "11:00"` (200), and the same PATCH returns 200. The cut-off is now 10:45. Once CHG and ORD use `cutoffAt`, the same move would also reopen subscribers' skips and changes for a day that has already locked, after the cook got that day's order list.
- **Fix:** Needs a client decision. Suggested Q-66: "When does a change to the cook's start time take effect: from the next working day whose cut-off has not passed, or at once?" Until it is answered, the safe default is: a new start time applies from the first working day whose cut-off (under the *old* time) has not passed. Store it as an effective-from value, or refuse the change while today is past its cut-off. Record the default in DESIGN.md §9.

### SC-03 · Medium · Confirmed · Untested · Events and setting changes are not checked by any test
- **Document:** design §7 (`cook.capacityChanged`, `cook.priceChanged` after commit); design §3 and DESIGN.md §9 (settings change behaviour without code).
- **Code:** `service.js:382`, `:407`; `settings.get` calls at `service.js:41`, `:102`, `:116`, `:249`; `jobs.js` `deadlineSchedule`.
- **Problem:** The probe shows both events fire, but no test asserts them. Nor does any test check that changing these settings changes behaviour: `cutoff.minutesBeforeCooking`, `fin.commissionPercent`, `cook.defaultCookingStartTime`, `cook.menuPublishDeadline`.
- **Fix:** Add tests: events received once each after commit and none on a refused capacity change; cut-off moves when the setting changes; the commission split follows the setting; a new profile takes the default start time; `dueOccurrences` follows the deadline setting.

### SC-04 · Medium · Confirmed · Untraced · The page of a hidden or not-yet-live cook opens for subscribers
- **Document:** design §5.2 only says INACTIVE cooks are "Hidden from search". No document covers the cook page.
- **Code:** `service.js:417` and `:435` return any existing profile. Unlike the other open choices, this one has no `TBD` or `Analyst proposal` comment.
- **Problem:** A subscriber can open `GET /cooks/:id` for a cook ops has hidden, or one still setting up, and see a price and menu.
- **Fix:** Mark it `// TBD Q-65` in the code. Raise Q-65: "Can subscribers open the page of a cook hidden from search (for example, their own current cook)?" Then add it to `MODULES.md` §5.2.

### SC-05 · Medium · Confirmed · Untraced · "Capacity cannot start in the past" is not in the spec
- **Document:** none. Spec §12 (Analyst Proposals) does not list it.
- **Code:** `service.js:369` is marked `// Analyst proposal`.
- **Problem:** `POST /cook/capacity {effectiveFrom: "2026-12-15"}` on 2026-12-16 returns 400. The rule is marked in the code, but the documents and the open-questions list do not record it.
- **Fix:** Add it to spec §12 and raise Q-64 ("Can a cook back-date a capacity change?") in `MODULES.md` §5.2.

### SC-06 · Low · Confirmed · Untraced / Deviates (minor) · Small differences from design §6
- `GET /ops/cooks` returns `{ items, nextCursor: null }` with no `limit` or `cursor` (DESIGN.md §4 says lists are paged). It also includes the cook's `phone`, which design §6 does not list.
- `PUT /cook/diet-capabilities` returns `{ codes }`, where design §6 says "list".
- `priceRupees` is capped at 100000 (`routes.js`). No document gives that limit.
- `PUT /cook/profile` changes only the fields sent (`service.js:219`), which is PATCH behaviour on a PUT route.
- COOK-TC-07 says "`effectiveFrom` dates" for prices. The data model and the code use `effective_at` / `effectiveAt`.
- **Fix:** Align design §6 and TC-07 with the code, or the code with the design. Add paging to `/ops/cooks` when SUB adds more cooks.

## Tasks ticked but not done
- **COOK-T-06** (automatic activation) is ticked, but its "does not appear in search" half only holds while the profile stays complete (SC-01).

## Untraced behaviour
- `service.js:369`: capacity cannot start in the past. Suggested Q-64 (SC-05).
- `service.js:417`, `:435`: hidden cooks' pages are visible. Suggested Q-65 (SC-04).
- `service.js:219`: a start-time change applies at once. Suggested Q-66 (SC-02).
- `routes.js`: price capped at ₹100,000 (SC-06).

## Limits
- I inspected the cook and ops screens by reading the code only, not in a browser. COOK-TC-26 (script in menu text) is not automated.
- `ord.maxCommittedFrom` is still a stub, so COOK-AC-03 is proven only against a stand-in for meals.

## Out of scope, noticed
- `opsList` runs several queries per cook (activation check, capacity, price) for every row (performance-review).
- In `web/src/cook/MenuPage.jsx`, the logic deciding whether a week can be edited is the client's guess at the server's rule (ux-review).

I can fix SC-01 and SC-03 now. SC-02 needs your call: should a new start time apply from the next day whose cut-off hasn't passed, or should the change be refused while today's cut-off has passed? I can also draft Q-64 to Q-66 into `MODULES.md` §5.2 and DESIGN.md §9.

---

### 👤 User · 23:05

build rest of the modules

**🤖 Claude:**

Building the remaining slots in order: 3 (SUB plus the pulled-forward ORD, FIN and PRM tasks), then 4 to 13. I'll work through them one at a time, without subagents.

Before slot 3 I'm fixing SC-01 from the COOK review, because SUB search depends on `activeCooks()`. For SC-02 I'll use the safe interim default (a new start time applies only from the next day whose cut-off hasn't passed) and record it as Q-66, so nothing waits on a decision.

Reading slot 3's documents first.

🔧 **Bash** — Read migration order and document sizes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n '/## 3. Migration Order/,/## 4/p' PLAN.md; wc -l MOD-03*/*.md MOD-06*/*.md MOD-13*/*.md MOD-04*/*.md
```

<details><summary>Result</summary>

```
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
     244 MOD-03-discovery-subscription/design.md
      96 MOD-03-discovery-subscription/plan.md
     170 MOD-03-discovery-subscription/spec.md
      76 MOD-03-discovery-subscription/tasks.md
      92 MOD-03-discovery-subscription/test-cases.md
     262 MOD-06-daily-orders-capacity/design.md
… (cut; 40 lines in full)
```

</details>

🔧 **Bash** — Read SUB design and plan

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-03-discovery-subscription" && cat design.md plan.md
```

🔧 **Bash** — Read SUB spec rules and test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-03-discovery-subscription" && sed -n '/## 4. Workflows/,/## 9. Open/p' spec.md; sed -n '/## 11. Security/,$p' spec.md; cat test-cases.md
```

🔧 **Bash** — Read ORD design and plan tasks

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-06-daily-orders-capacity" && cat design.md; sed -n '/## 4. Tasks/,/## 6/p' plan.md
```

🔧 **Bash** — Read FIN design first part

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-13-payments-payouts-reconciliation" && sed -n '1,200p' design.md
```

🔧 **Bash** — Read rest of FIN design, FIN plan, PRM trial table

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n '200,261p' MOD-13-payments-payouts-reconciliation/design.md; sed -n '/## 4. Tasks/,/## 6/p' MOD-13-payments-payouts-reconciliation/plan.md; grep -n "PRM-T-01" -A1 MOD-04-trial-referral/plan.md; sed -n '/## 4. Data Model/,/## 5/p' MOD-04-trial-referral/design.md
```

<details><summary>Result</summary>

```
# MOD-03 SUB — Discovery & Subscription: Design

| Field | Value |
|---|---|
| Module | MOD-03 · Code `SUB` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

A subscriber searches cooks within a radius, opens a cook's page (menu, price, rating), records dietary needs, and buys a calendar-month lunch subscription for themselves or a group. Buying holds capacity on every working day of the period, then hands off to MOD-13 for payment. Payment success activates the subscription; failure or timeout releases the hold.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| SUB-WF-04 step 2 (Q-02) | D-08: per-meal price × working days | `amount = members × workingDays × mealPrice` |
| SUB-WF-04 step 2 (Q-16a) | D-09: `mealPrice = cookPrice + 10%` | Price split frozen on the subscription |
| SUB-WF-04 step 5 (Q-16b) | D-12: price change applies from the next month | Subscription stores the price version it was bought at; renewals take the current price |
| Q-34 | D-16: Mon–Fri, holidays not excluded | `calendar.workingDays(from, to)` = Mon–Fri |
| Q-02 "one lunch per working day" | D-07, FR-02: lunch only, one per working day | No meal-type field anywhere (SUB-AC-08) |
| `Subscription.status = PAUSED` | Pause is per meal (MOD-05) | `PAUSED` removed from subscription status |

… (cut; 340 lines in full)
```

</details>

<details><summary>Result</summary>

```
## 4. Workflows

### SUB-WF-01 Find nearby cooks
1. The subscriber gives a location (current location or a saved address).
2. The system lists `ACTIVE` cooks within the "near" rule (**Q-01**).
3. Each result shows: name, price (MOD-02), rating (MOD-11), whether the cook can take more subscribers (spare capacity from MOD-06), and whether the cook can meet the subscriber's dietary needs (**Q-05**).
4. The order of results is part of allocation (FR-61, FR-62, **Q-27**). MOD-06 provides the ranking.

### SUB-WF-02 View cook detail
Shows the cook's profile, current weekly menu (FR-04), price and rating.

### SUB-WF-03 Record dietary needs
1. The subscriber records needs: allergies and Jain at minimum (FR-05).
2. Fixed list or free text is **TBD Q-05**.
3. Dietary needs are copied onto each daily meal (MOD-06), so a backup cook (MOD-07) can see them (FR-32).

### SUB-WF-04 Subscribe and pay in advance
1. The subscriber picks a cook and a start date.
2. The system works out the working days in the period (**"month" definition: Q-41; working days: Q-34**) and the amount (**price basis: Q-02**).
3. The system checks the cook has room for one more lunch on every working day in the period (SUB-RL-02). If not, the subscription is refused. Whether a waitlist is offered is **Q-39**.
4. The subscriber pays in advance through MOD-13. The subscription is `PENDING_PAYMENT` until payment succeeds.
5. On success the status becomes `ACTIVE`, the price is frozen on the subscription (see Q-16b), and MOD-06 creates the daily meals.
6. If payment fails, the reserved capacity is released.

### SUB-WF-05 Group subscription
… (cut; 209 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-06 ORD — Daily Orders & Capacity Allocation: Design

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Owns the `meal` table (one lunch, one person, one working day) and its status machine. Every assignment of a meal to a cook, from any module, goes through one function, `tryAssign`, which checks capacity inside the same write transaction. A job locks meals at their cut-off; the cook then sees the final list with dietary notes and marks meals ready. A ranking score orders cooks for search and breaks ties for backup.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| ORD-WF-03 (Q-11a) | D-10: lock at 15 min before the cook starts cooking | Each meal stores `cutoff_at`; job locks when `now ≥ cutoff_at` |
| ORD-WF-02 step 1 (Q-12a) | D-11: late-cancelled meal not delivered, cook paid in full | `CANCELLED_LATE` counts as committed (the cook has bought for it) |
| Q-34, ORD-EC-04 | D-16: Mon–Fri; holidays not excluded | Meals on every Mon–Fri in the period |
| ORD-WF-06 step 3 (Q-27, part) | D-13: backup = **nearest** cook | Ranking orders search; for backup it is only a tie-breaker after distance |
| (design) | Payment hold (MOD-03) and ops ending a subscription | Two statuses added: `HELD`, `CANCELLED_BY_OPS` |

## 3. Interim Defaults
… (cut; 300 lines in full)
```

</details>

<details><summary>Result</summary>

```
# MOD-13 FIN — Payments, Payouts & Reconciliation: Design

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Every money movement is a **balanced double-entry transaction** in an append-only ledger, linked to its source (payment, meal, incident, referral, payout). Advance payments come in through a gateway adapter (a mock gateway until one is chosen). A daily job settles each meal's final outcome. A weekly job builds cook payouts from what each cook is owed, and finance marks them paid. A month-end report runs checks R-0 to R-8. They must all balance exactly.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| FIN-WF-02 step 1 (Q-02, Q-16a) | D-08 per meal × days; D-09 commission **on top**, cook gets 100% | Meal charge `M = P + K`, `K = 10% of P`; cook earns `P` |
| FIN-WF-02 step 3 (Q-12a) | D-11: cook paid in full for late cancellation | `CANCELLED_LATE` settles like a delivered meal |
| FIN-WF-02 step 4 (Q-19a, C-3) | D-19: customer pays original price; backup cook paid own price; Dabba absorbs difference | Backup line `BACKUP_DIFF = P − B` (Dabba's gain or cost) |
| FIN-RL-07 (Q-16b, C-4) | D-12: new price from next month | Meals carry frozen prices; nothing is re-priced |
| FIN-WF-03 step 2 (Q-24) | D-20: full refund of that meal | `COMPENSATION = M` |
| (new) | D-14: no backup → refund for that meal | `UNFULFILLED` → non-billable credit of `M` |

… (cut; 200 lines in full)
```

</details>

<details><summary>Result</summary>

```
| `PUT /cook/bank` | COOK | bank fields | masked view (last 4 digits) |
| `GET /fin/ledger` | FINANCE | `from, to, type, account, party` | lines; `?format=csv` |
| `GET /fin/payouts` | FINANCE | `week, status` | list; CSV |
| `POST /fin/payouts/:id/paid` | FINANCE | `{ reference }` | payout |
| `POST /fin/refunds` | FINANCE | `{ subscriberId, amountPaise }` | refund |
| `POST /fin/reversals` | FINANCE | `{ txnId, reason }` | reversal txn |
| `GET /fin/reconciliation` | FINANCE | `month` | checks R-0 to R-8; CSV |
| `GET /fin/rider-liability` | FINANCE, OPS | `month` | memo list |

## 7. Events and Jobs

| Item | Detail |
|---|---|
| Listen | `meal.statusChanged` (late finals), `incident.decided`, `incident.faultChanged`, incident closed, referral reward call from MOD-04 |
| `subscription.paymentFailed`, `payout.created` | To SUB / OPS |
| Job `settleDay` | 18:00 daily |
| Job `weeklyPayout` | Monday 10:00 |
| Job `monthEnd` | 1st of month 02:00 |

Settings: `fin.commissionPercent = 10`, `fin.nonBillableMode`, `fin.dailySettlementTime`, `fin.payoutDay`, `fin.payoutTime`, `fin.gateway`.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
… (cut; 162 lines in full)
```

</details>

🔧 **Bash** — Fix COOK activation and start-time cut-off

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
def edit(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s, (p, a[:60])
        s=s.replace(a,b)
    open(p,'w').write(s)

edit('migrations/002_cook.sql',[(
"""  cooking_start_time  TEXT NOT NULL DEFAULT '09:00',   -- HH:MM IST (D-10, Q-11b)
""","""  cooking_start_time  TEXT NOT NULL DEFAULT '09:00',   -- HH:MM IST (D-10, Q-11b)
  prev_start_time     TEXT,                      -- start time before the last change; used up to start_time_from
  start_time_from     TEXT,                      -- first date the current start time applies (today's cut-off never moves, ORD design 5.3)
""")])

edit('src/modules/cook/repo.js',[(
"""export function setStatus(cookId, status, at, conn = db()) {""",
"""/** Record a start-time change that applies from `fromDate`; earlier dates keep `prevStartTime`. */
export function setStartTimeChange(cookId, { prevStartTime, fromDate }, conn = db()) {
  conn.prepare('UPDATE cook_profile SET prev_start_time = ?, start_time_from = ? WHERE user_id = ?').run(prevStartTime, fromDate, cookId);
}

export function setStatus(cookId, status, at, conn = db()) {""")])

edit('src/modules/cook/service.js',[
# SC-01: deactivate when incomplete
("""/**
 * Run a cook's write and activate the profile when that write completes it. Activation happens
 * only on the change from incomplete to complete, so a cook ops has hidden stays hidden.
 */
… (cut; 121 lines in full)
```

<details><summary>Result</summary>

```
16:import { ord } from '../ord/stub.js';
```

</details>

**🤖 Claude:**

Now the slot 3 migrations: `003_sub`, `004_prm` (pulled forward), `005_ord` (pulled forward) and `013_fin` (pulled forward).

🔧 **Bash** — Write slot 3 migrations

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/migrations" && cat > 003_sub.sql <<'EOF'
-- 003_sub.sql: MOD-03 SUB, Discovery & Subscription (SUB design Section 4).
-- Calendar-month lunch subscriptions (Q-41 default) with a frozen price (D-09, D-12), groups as
-- members of one subscription (Q-04 default), and the purchase unit FIN collects payment for.

CREATE TABLE saved_address (
  id             INTEGER PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES user(id),
  label          TEXT NOT NULL,                 -- "Office", "Home"
  address        TEXT NOT NULL,
  lat            REAL NOT NULL,
  lng            REAL NOT NULL,
  drop_note      TEXT,                          -- FR-42
  reception_only INTEGER NOT NULL DEFAULT 0 CHECK (reception_only IN (0,1)),
  created_at     TEXT NOT NULL,
  deleted_at     TEXT                           -- hidden from the list; kept because meals and subscriptions refer to it
);
CREATE INDEX saved_address_user ON saved_address(user_id);

CREATE TABLE dietary_need (
  user_id   INTEGER NOT NULL REFERENCES user(id),
  code      TEXT NOT NULL,                      -- JAIN | VEG | PEANUT | TREE_NUT | DAIRY | GLUTEN | SOY | SESAME | EGG
  PRIMARY KEY (user_id, code)
);
CREATE TABLE dietary_note (
  user_id    INTEGER PRIMARY KEY REFERENCES user(id),
  note       TEXT CHECK (note IS NULL OR length(note) <= 200),
  updated_at TEXT NOT NULL
);

… (cut; 309 lines in full)
```

<details><summary>Result</summary>

```
000_core.sql
001_iam.sql
002_cook.sql
003_sub.sql
004_prm.sql
005_ord.sql
013_fin.sql
```

</details>

<details><summary>📦 Context summary (conversation was compacted at 23:09)</summary>

This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.

Summary:
1. Primary Request and Intent:
   - The project is **Dabba** (a home-cook lunch subscription marketplace) in `/Users/coditas/Desktop/AI Assignment/Assignment 1/`, with documents in `modules/` and code in `server/` (Express + node:sqlite) and `web/` (React + Vite). The parent repo (`..`) holds a different project (Interview Tracking System); do not mix them or reuse its code.
   - The user ran `/build-module mod-1`, then `/spec-conformance-review mod-1`, then `/build-module` with no args (I took the next slot, MOD-02 COOK), then `/spec-conformance-review mod-2`.
   - **Most recent request: "build rest of the modules"**, meaning slots 3 to 13 in build order: slot 3 MOD-03 SUB plus pulled-forward PRM-T-01, ORD-T-01–T-06 and FIN-T-01–T-04; then slot 4 MOD-05 CHG, 5 MOD-06 ORD (T-07–T-18), 6 MOD-13 FIN (T-05–T-07, T-09–T-13, T-15, T-16), 7 MOD-07 BKP, 8 MOD-08 DLV (plus IAM-T-19), 9 MOD-09 BOX, 10 MOD-10 CMP (plus FIN-T-08), 11 MOD-04 PRM (T-02–T-11), 12 MOD-11 RAT, 13 MOD-12 OPS (plus FIN-T-14, FIN-T-17).
   - Build-module skill rules:
     - Work task by task, in order, myself; **no subagents** (also a saved memory: "never use Agent/fork; do every task step by step myself").
     - Every behaviour traces to RL/WF/EC/AC/SEC/D-xx or a DESIGN.md §9 default. Behaviour no document gives is marked `// TBD Q-xx` or `// Analyst proposal` and reported.
     - Open-question values are settings in `server/seed/settings.js`, read with `settings.get()` at call time.
     - Each new file gets a header comment naming the module and design sections.
     - Run `cd server && npm test` after each task. Tick `tasks.md` boxes only when the code is in and tests pass. Update the `modules/TASKS.md` progress table.
     - Tests: one `test()` per `<CODE>-TC-nn`, named `'<CODE>-TC-nn <title>'`; use the harness and fake clock; Web cases are not automated (list them in the report).
     - Finish each slot with migrate and seed:reset on a scratch DB, then a short report in the skill's format, suggesting `spec-conformance-review` next.
     - **Do not commit unless the user asks.**
   - The user answered two decisions (AskUserQuestion):
     - SC-01 (IAM review): "Listener after commit (Recommended)". The cook profile is created by COOK's `user.created` listener after commit. Docs were updated.
     - MOD-02 activation conflict: "Menu not required (Recommended)". Activation needs location, address, area, capacity and price only; the menu is a separate checklist step. Docs were updated.
   - CLAUDE.md editing rules:
     - Modules add no requirements.
     - New open questions continue numbering after Q-61 and go in `MODULES.md` §5.2. Q-62 to Q-66 have only been suggested in reports; none is added yet.
     - Interim defaults go in DESIGN.md §9.
   - Privacy: never share the user's email ([email removed]) or personal details with external services.

2. Key Technical Concepts:
   - Node ≥22.5 `node:sqlite` (synchronous); `tx.immediate(fn, conn)` wraps BEGIN IMMEDIATE, nests by joining, and refuses `await` inside.
   - `bus.publish(type, payload, conn)` writes a `domain_event` row and dispatches after commit; `bus.on(type, fn, name)`.
   - `core/jobs.js` schedules: `{everyTick}`, `{everyMinutes}`, `{daily:'HH:MM'}`, `{weekly:{day,time}}`, `{monthly}`; values may be functions. `run(ctx)` gets `ctx.date`; run keys in `job_run`.
   - `core/settings.js`: `define`/`get`/`set`; types int, number, bool, string, time, enum, list, json. I added `pattern` support for string keys.
   - `core/errors.js`: `AppError(code,status,details,msg)`, `fail(code,msg,details)`, `validate(schema, body)` (drops unknown fields). `CODES` includes VALIDATION, UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, CAPACITY_FULL, AFTER_CUTOFF, DUPLICATE, INVALID_STATE (409), NOT_WORKING_DAY, TRIAL_NOT_ELIGIBLE, DIET_MISMATCH (422), and CAPACITY_BELOW_COMMITTED (409), which I added.
   - `core/auth.js`: `auth()` uses a pluggable resolver that IAM installs; `guard(...roles)` middleware now has a `.roles` property.
   - `core/clock.js`: `now`, `nowIso`, `istDate`, `istToUtc`, `useFakeClock`.
   - `core/calendar.js`: `today`, `isDate`, `weekdayName`, `addDays`, `workingDays`, `mondayOf`, `monthBounds`, `cutoffAt(date,start,minutes)`, `isAtOrAfterCutoff`, `nextWorkingDay`, etc.
   - `core/geo.js`: `distanceKm({lat,lng},{lat,lng})`, which throws on null points.
   - `core/money.js`: `rupeesToPaise` (integer rupees only), `percentOf` (half-up), `mulDivHalfUp`.
   - `core/notify.js`: `sendOtp`, `setOtpSender`, `send`.
   - Module object: `{ code, routes: () => Router, init, jobs }`, registered in `server/src/modules/index.js` (currently `[iam, cook]`).
   - Migrations `NNN_name.sql` run in filename order; a `-- @append-only <table>` line adds no-update/no-delete triggers. Migration order: 000 core, 001 iam, 002 cook, 003 sub, 004 prm, 005 ord, 006 chg, 007 bkp … 012 ops, 013 fin.
   - Money is integer paise. The 10% commission is added on top (D-09). Per-meal price × working days (D-08). A price change applies from next month via a frozen snapshot (D-12). Cut-off = start time − 15 min, and a request at the cut-off is late (D-10). Working days are Mon–Fri with holidays not excluded (D-16).
   - Web: `api.js` (Bearer token, ApiError), `auth.jsx` (`useAuth`, `signIn`, `signOut`), `RequireArea`, `AreaLayout({title, nav})`, `format.js` (`formatRupees`, `formatDate`, `formatDateTime`), and the route areas customer, cook, rider (PWA), ops.

3. Files and Code Sections (all created or modified this session):
   - **IAM (slot 1, done; 19/20 tasks; IAM-T-19 waits for slot 8):**
     - `server/migrations/001_iam.sql`: tables `user`, `otp_challenge`, `session` (with an `end_reason` CHECK), `identity_key`.
     - `server/src/core/phone.js`: `normalizePhone`. Defaults to +91; Indian mobiles must start with 6–9.
     - `server/src/modules/iam/roles.js`: `ROLE_APP`, `APPS`, `STAFF_ROLES`, `SESSION_TTL_MS` (30 days for customer, cook and rider; 12 h for ops), `canUseApp`.
     - `server/src/modules/iam/repo.js`: users, challenges, sessions, identity keys. `endUserSessions` returns the number of live sessions.
     - `server/src/modules/iam/otp.js`: `sha256`, `createChallenge` (in its own tx; code sent via `afterCommit`), `verify` (returns a reason: NOT_FOUND, WRONG_PURPOSE, USED, EXPIRED at `>=`, TOO_MANY_ATTEMPTS, WRONG_CODE), `MAX_ATTEMPTS=5`, `messageFor`.
     - `server/src/modules/iam/session.js`: `create`, `end`, `endAllFor`, `resolveToken` (touches `last_seen_at` at most once a minute; returns `{id, role, app, sessionId}`).
     - `server/src/modules/iam/service.js`:
       - `requestOtp`, `signup`, `login`. A failed OTP check returns from the tx rather than throwing, so the attempt is counted; the error is then thrown as 401 UNAUTHENTICATED with `details.reason`.
       - `logout`, `me`, `updateMe`, `createStaff`, `listUsers`, `getUser` (with sessions), `deactivate` (refuses deactivating your own account; marked Analyst proposal), `revokeSessions`.
       - Export `iam = {userById, identityKeysOf, addPaymentKey, createStaff, deactivate, revokeSessions}`; also `toUserDto`.
     - `server/src/modules/iam/routes.js`: `/auth/otp`, `/auth/signup` (201), `/auth/login`, `/auth/logout` (204), `GET`/`PATCH /me`, `/admin/users` (POST OPS; GET OPS, FINANCE), `GET /admin/users/:id` (OPS, FINANCE), deactivate, `sessions/revoke`.
     - `server/src/modules/iam/index.js`: `init` calls `setSessionResolver(resolveToken)`.
     - `server/src/modules/iam/iam.test.js`: IAM-TC-01 to TC-23 plus an extra. TC-07 is skipped (web, slot 8). TC-10 is now a real test that checks the `cook_profile` row.
     - `server/seed/iam.js`: `SEED_USERS`. Ops is +919800000001; finance 02; cooks 03–05 (Kamala, Meena, Sunita); riders 06–07; subscribers 10–19.
     - Web: `web/src/shared/auth/{device.js, apps.js (APPS, appForPath, displayPhone), AuthFlow.jsx}`, `web/src/shared/LoginPage.jsx`, `web/src/ops/users/{UsersList, AddUser, UserDetail}.jsx`, and styles in `web/src/styles.css`.
   - **Core and harness changes:**
     - `server/test/harness.js`:
       - The resolver and access rules are now reset before bootstrap.
       - OTP capture via `setOtpSender`; `lastOtp(phone)`; `login(http, {phone, role, app?, deviceId?})` returns `{token, user, status, body}`.
       - `factories.define('user')` takes overrides role, name, phone (default `+9197xxxxxxxx`), status and createdBy.
       - `factories.define('cook')` builds a complete ACTIVE profile: price ₹120, capacity 10 from 2000-01-03, lat 18.5204 / lng 73.8567, start 09:00. With `complete:false` it makes only an empty profile. Returns the user plus `cookId`.
     - `server/src/core/auth.js`: comments updated; `guardMiddleware.roles`.
     - `server/src/core/settings.js`: string `pattern` check.
     - `server/src/core/errors.js`: `CAPACITY_BELOW_COMMITTED: 409`.
     - `server/seed/index.js`: steps settings → iam → cook.
     - `server/seed/settings.js` keys:
       - `cutoff.minutesBeforeCooking` (15)
       - `iam.otpTtlSeconds` (300)
       - `cook.defaultCookingStartTime` ('09:00')
       - `cook.menuPublishDeadline` ('FRI 18:00', with a pattern)
       - `cook.dietCapabilityCodes` (JAIN, VEG, NO_PEANUT, NO_TREE_NUT, NO_DAIRY, NO_GLUTEN, NO_SOY, NO_SESAME, NO_EGG)
       - `fin.commissionPercent` (number, 10)
   - **COOK (slot 2, done 17/17):**
     - `server/migrations/002_cook.sql`: `cook_profile`, `cook_diet_capability`, `weekly_menu`, `menu_day` (length CHECKs), `capacity_version`, `price_version` (both append-only). **Just edited:** added columns `prev_start_time TEXT` and `start_time_from TEXT`. Dev databases need `npm run seed:reset`.
     - `server/src/modules/cook/repo.js`: profile, capabilities, menu, capacity and price queries. **Just added** `setStartTimeChange(cookId, {prevStartTime, fromDate}, conn)`.
     - `server/src/modules/cook/service.js`:
       - `ensureProfile`, `onUserCreated`, `activationMissing`, `withActivation`, `capacityOn`, `priceSplit`, `currentPrice`, `cutoffAt`, `capabilitiesFor`, `dietMatches`, `menuFor`, `activeCooks`.
       - `getProfile` (includes `menus.thisWeek` and `menus.nextWeek` status), `updateProfile` (partial), `setCapabilities`, `getMenu` (`lockedDates`), `saveMenu`, `publishMenu`, `editDay`, `getCapacity`, `setCapacity` (refuses past `effectiveFrom`; Analyst proposal), `getPrices`, `setPrice`, `publicProfile` (optional `from` point, rating stub), `publicMenu`, `opsList`, `opsSetStatus`.
       - Export `cook = {capacityOn, currentPrice, priceSplit, cutoffAt, dietMatches, menuFor, activeCooks, ensureProfile}`. Constants START_TIME_MIN/MAX, MAX_MEALS_PER_DAY=200, DISH_MAX=80, DESCRIPTION_MAX=300.
       - **Just edited:**
         - (a) SC-01 fix: `withActivation` now also sets INACTIVE when a write leaves the profile incomplete. `activeCooks` filters on account ACTIVE and non-null lat/lng.
         - (b) SC-02 fix: new `startTimeOn(p, date)`. `cutoffAt` uses it. `updateProfile` records `setStartTimeChange` with `fromDate = tomorrow` when the start time changes, returns `startChanged`, and publishes `cook.startTimeChanged {cookId, fromDate}` after the tx. `profileDto` gains `startTimeFrom`.
         - Still imports `ord` from `'../ord/stub.js'` (line 16); this must switch to the real ORD service.
     - `server/src/modules/cook/routes.js`: all design §6 routes. `/cooks/:id` accepts optional `?lat&lng`.
     - `server/src/modules/cook/jobs.js`: `deadlineSchedule`, `runMenuDeadline`, `menuDeadlineJob` (name `cook.menuDeadline`, weekly).
     - `server/src/modules/cook/index.js`: registers the `user.created` listener and the jobs.
     - `server/src/modules/cook/cook.test.js`: COOK-TC-01 to TC-27 plus an extra. TC-08 (SUB) and TC-26 (web) are skipped. It uses `setStub` from `../ord/stub.js`, which must be updated when the stub is removed.
     - `server/src/modules/ord/stub.js`: `ord.maxCommittedFrom` returns `{peak:0, days:[]}`; `setStub(overrides)`.
     - `server/src/modules/rat/stub.js`: `ratingSummary()` returns `{label:'New', average:null, count:0}`.
     - `server/seed/cook.js`: 3 Pune cooks (Kothrud, Baner, Viman Nagar) with diets, prices 120/100/150, capacity 10/15/8, start times 09:00/08:30/10:00, published menus this and next week.
     - Web: `web/src/cook/{week.js, useCookProfile.js, SetupChecklist.jsx, MapPin.jsx (react-leaflet CircleMarker, OSM tiles), ProfilePage.jsx, MenuPage.jsx, CapacityPage.jsx, PricePage.jsx, routes.jsx}`, `web/src/ops/cooks/CooksList.jsx`, `web/src/ops/routes.jsx` (nav Users and Cooks). npm installed `leaflet` and `react-leaflet` (with audit warnings).
   - **Docs updated:**
     - `modules/MOD-01-identity-accounts/{design.md §5.5, plan.md IAM-T-12, tasks.md}`: listener after commit.
     - `modules/MOD-02-cook-profile-menu/design.md §5.2`: menu not required.
     - `modules/MOD-02-cook-profile-menu/test-cases.md` TC-23 reworded.
     - `MOD-01 tasks.md` and `MOD-02 tasks.md` ticked.
     - `modules/TASKS.md`: status "Slots 0–2 done…", MOD-01 19/20, MOD-02 17/17, total 51/215, build notes for slots 1 and 2.

4. Errors and fixes:
   - The harness's `setupTest` called `setSessionResolver(null)` after bootstrap, which wiped IAM's resolver. Fixed by resetting before bootstrap.
   - The settings validator ignored `pattern`. Added support.
   - Nested `<button>` inside `<Link>` in UsersList. Replaced with `navigate('new')`.
   - Muddled MenuPage edit logic. Replaced with `wholeWeek` and `perDay` flags.
   - IAM review findings, not yet fixed (except where noted):
     - SC-01: resolved by the user's decision.
     - SC-02: GET /admin/users/:id is not in the API table.
     - SC-03: self-deactivation untraced; suggested Q-62.
     - SC-04: phone search misses formatted numbers.
     - SC-05: +91 rule.
     - SC-06: OTP error code.
     - SC-07: untested throttle, payment key and seed.
     - SC-08: minor shape differences.
   - MOD-02 review findings:
     - SC-01 (High), a live cook can clear their location and stay in search: **being fixed now**.
     - SC-02 (High), a start-time change reopens a passed cut-off: **being fixed now**, using ORD design §5.3 "today's cut-off never moves".
     - SC-03: events and setting changes untested.
     - SC-04: hidden cook page visible; suggested Q-65.
     - SC-05: capacity-in-past Analyst proposal; Q-64.
     - SC-06: minor.
   - Checks run:
     - IAM: 60 pass / 2 skipped.
     - After COOK: 87 pass, 0 fail, 3 skipped (90 total).
     - Web build OK; web tests 2 pass.
     - Seed on a scratch DB is idempotent.
     - Job `dueOccurrences` gives Fri 18:00 IST = 12:30 UTC.
     - Probes confirmed SC-01 and SC-02 and that both events fire.
     - **The tests have not been re-run since the just-applied COOK edits.**

5. Problem Solving and design choices for slot 3 (planned, not yet coded):
   - **ORD:**
     - Real `ord` service at `server/src/modules/ord/` with `status.js` (`transition`), `capacity.js` (`tryAssign`, `holdMeal`, `confirmHeld`, `releaseHeld`, `assignMeal`, `reschedule`, `moveToCook`, `setDayAddress`, `committed`, `spare`, `maxCommittedFrom`) and `meals.js` (code, diet snapshot, `refreshDietSnapshots` on `diet.changed`).
     - Keep a `rankScore` stub until ORD-T-12. COOK must import the real `maxCommittedFrom`, and `cook.test.js` must get its fixture another way (real meals or factory).
     - Unavailability check: a hook (`setUnavailabilityCheck`) that BKP installs in slot 7.
   - **Meal code:** "4-char cook code + 4-digit daily sequence" conflicts with `code UNIQUE`. Plan: `UNIQUE(date, code)` and report it as a document conflict.
   - **FIN:**
     - `013_fin.sql`, `ledger.js` (`post` with Σ=0 and idempotency key, `balance`, `creditBalance`), `core/payments/` (gateway interface plus MockGateway with HMAC-signed callbacks; secret from env with a dev default), `payments.js` (`createPayment`, `POST /payments/webhook/:gateway`, `GET /payments/:id`).
     - Change `app.js` to `express.json({verify})` so the webhook gets the raw body.
     - Mock checkout HTML page with Pay/Fail buttons.
     - ADVANCE source_type 'PURCHASE'.
     - Available credit = balance − credit applied to PENDING purchases.
     - Late success after expiry: store it and publish an event; the full handling is FIN-T-05 in slot 6.
   - **SUB:**
     - Migration, settings (`sub.searchRadiusKm=5`, `sub.paymentHoldMinutes=15`, `sub.renewOfferFromDay=25`).
     - Addresses: soft-delete with a `deleted_at` column (deviation; FK safety); 409 if used by an active or pending subscription.
     - Diet: adding JAIN also adds VEG.
     - Search, quote (first open day), subscribe (one tx; collect all full dates; members overlap → 409 DUPLICATE), activation and failure.
     - `expireHolds` uses `<=` (matches TC-17).
     - Invites: tied to the phone; the accepter's phone must match.
     - Add member, list and detail with `canRenew`, end job, renew, ops end (SCHEDULED → CANCELLED_BY_OPS), seed, screens SUB-S01–S09, harness `subscription` and `meal` factories.
   - **Concurrency tests:** Promise.all over HTTP (one process), plus an extra-connection insert to show the count is re-read inside the tx.

6. All user messages:
   - "/build-module mod-1" (skill invocation with args mod-1)
   - "/spec-conformance-review mod-1"
   - "/build-module" (no args)
   - AskUserQuestion answers: SC-01 → "Listener after commit (Recommended)"; Activation → "Menu not required (Recommended)".
   - "/spec-conformance-review mod-2"
   - "build rest of the modules"

7. Pending Tasks:
   - Finish the COOK SC-01 and SC-02 fixes:
     - Switch the COOK import from `ord/stub.js` to the real ORD service once it is built.
     - Add tests for deactivation on incomplete and for the start-time-from-tomorrow rule, and fix `cook.test.js`'s use of `setStub`.
     - Run `npm test`.
   - Build slots 3 to 13 fully: migrations, settings, services, routes, jobs, seed, screens, tests, ticks in `tasks.md` and `modules/TASKS.md`, removing stubs per PLAN.md §4, and a report per slot.
   - Record new open questions (Q-62 onward) in `MODULES.md` §5.2 and DESIGN.md §9 where defaults are used. So far only Q-62 to Q-66 are suggested in reports.
   - Do not commit.

8. Current Work:
   Starting the "build rest of the modules" request. Before slot 3, I applied the COOK review fixes:
   - In `server/src/modules/cook/service.js`, `withActivation` now sets INACTIVE when the profile becomes incomplete.
   - `activeCooks` filters on non-null lat/lng.
   - New `startTimeOn(p, date)`, used by `cutoffAt`.
   - `updateProfile` records `prev_start_time`/`start_time_from` (= tomorrow) via `repo.setStartTimeChange` and publishes `cook.startTimeChanged`.
   - `002_cook.sql` gained the `prev_start_time` and `start_time_from` columns.
   
   The last command output showed `16:import { ord } from '../ord/stub.js';`, which still needs to point at the real ORD service. I have read all slot 3 documents: SUB design, plan, spec and test cases; ORD design and plan; FIN design and plan; the PRM trial table schema.

9. Optional Next Step:
   Continue the user's request "build rest of the modules" with slot 3:
   1. Run `cd server && npm test` to verify the COOK fixes.
   2. Write `003_sub.sql`, `004_prm.sql` (trial, trial_identity, trial_refusal, referral_code, referral), `005_ord.sql` (meal with UNIQUE(subscriber_id, date), meal_event append-only, cook_rank) and `013_fin.sql`.
   3. Build the ORD core (ORD-T-02–T-06), replacing the `maxCommittedFrom` stub and the COOK import.
   4. Build FIN-T-01–T-04 (ledger, mock gateway, payments webhook).
   5. Build SUB-T-01–T-19 (settings, addresses, diet, search, quote, subscribe, activation, expiry, groups, renew, ops end, seed, screens, `sub.test.js`).
   6. Tick tasks, update `modules/TASKS.md`, and report. Then proceed to slot 4 (MOD-05 CHG) and onward.

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: /Users/coditas/.claude/projects/-Users-coditas-Desktop-AI-Assignment-Assignment-1/92af73c4-e453-4526-9391-ea4d3fb7ae2b.jsonl
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.

</details>

🔧 **Bash** — Run tests and list server files

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm test 2>&1 | tail -15; find src test seed -type f | sort; wc -l src/core/*.js
```

<details><summary>Result</summary>

```
✔ IST conversions (1.612908ms)
✔ working days are Monday to Friday, holidays not excluded (D-16) (0.368937ms)
✔ workingDays and countWorkingDays include both ends (1.771491ms)
✔ working-day arithmetic and "N working days ago" (0.437796ms)
✔ month bounds (calendar month, Q-41) and week start (0.815475ms)
✔ cut-off: start − 15 min; a request AT the cut-off is late (D-02, D-10) (0.41952ms)
✔ invalid dates are refused (0.908139ms)
ℹ tests 90
ℹ suites 0
ℹ pass 87
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
ℹ duration_ms 951.29243
seed/cook.js
seed/iam.js
seed/index.js
seed/settings.js
src/app.js
src/bootstrap.js
src/config.js
src/core/auth.js
src/core/bus.js
src/core/calendar.js
… (cut; 74 lines in full)
```

</details>

🔧 **Bash** — Read core db, bus, auth, app

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat src/core/db.js src/core/bus.js src/core/auth.js src/app.js src/bootstrap.js src/modules/index.js
```

🔧 **Bash** — Read harness and errors

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat test/harness.js src/core/errors.js | head -400
```

<details><summary>Result</summary>

```
// Test harness (CORE-T-13). `node --test` runs each test file in its own process, so each
// file gets a fresh database by calling setupTest() once.
//
//   import { setupTest, startHttp, factories } from '../harness.js';
//   const t = setupTest();                    // fresh :memory: db, migrations, fake clock, settings
//   t.clock.set('2026-12-14 08:44');          // IST local time, or ISO UTC
//   const http = await startHttp();           // real HTTP server on a random port
//   const res = await http.get('/api/v1/me/notifications', { token });
//
// Factories: modules register builders in their slot (IAM: user; COOK: cook; SUB:
// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
//
// Login: IAM's init() installs the real session resolver. login(http, user) signs a user
// in through POST /auth/otp + /auth/login (the code is captured from core/notify.js) and
// returns the bearer token. useTestAuth() swaps in a token map instead, for core tests
// that run without IAM.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';
import { bootstrap } from '../src/bootstrap.js';
import { createApp } from '../src/app.js';
import { closeDb } from '../src/core/db.js';
import { useFakeClock } from '../src/core/clock.js';
… (cut; 388 lines in full)
```

</details>

<details><summary>Result</summary>

```
// core/db.js: SQLite through node:sqlite, transactions, migrations, append-only triggers.
// DESIGN.md Section 3. node:sqlite is synchronous: every check-then-write runs inside
// tx.immediate(), which takes the write lock first (BEGIN IMMEDIATE).

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nowIso } from './clock.js';

export const MIGRATIONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../migrations');

let current = null;

/** Open a database (file path or ":memory:") and make it the current one. */
export function openDb(file = ':memory:') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const conn = new DatabaseSync(file);
  conn.exec('PRAGMA foreign_keys = ON');
  conn.exec('PRAGMA busy_timeout = 5000');
  if (file !== ':memory:') conn.exec('PRAGMA journal_mode = WAL');
  current = conn;
  return conn;
}

… (cut; 345 lines in full)
```

</details>

🔧 **Bash** — Read COOK service and routes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat src/modules/cook/service.js src/modules/cook/routes.js src/modules/cook/index.js src/modules/ord/stub.js
```

<details><summary>Result</summary>

```
// MOD-02 COOK service: profile and activation, weekly menu, capacity, price, and the read
// functions other modules use (COOK design Sections 5, 6, 7; spec COOK-WF-01 – WF-04).
// v0.3: per-meal price (D-08), 10% added on top (D-09), new price from the subscriber's next
// month via the subscription's frozen snapshot (D-12, MOD-03), Mon–Fri (D-16), cut-off from the
// cook's start time (D-10).

import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { distanceKm } from '../../core/geo.js';
import { percentOf, rupeesToPaise } from '../../core/money.js';
import { iam } from '../iam/service.js';
import { ord } from '../ord/stub.js';
import { ratingSummary } from '../rat/stub.js';
import * as repo from './repo.js';

/** Cooking start time range (COOK design 3, Until Q-11b is answered). */
export const START_TIME_MIN = '06:00';
export const START_TIME_MAX = '11:00';
/** Sanity cap on meals per day (COOK design 5.4). */
export const MAX_MEALS_PER_DAY = 200;
/** Menu text limits (COOK design 4, COOK-SEC-04). */
… (cut; 652 lines in full)
```

</details>

🔧 **Bash** — Size of module docs

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && wc -l */design.md */spec.md */test-cases.md */plan.md PLAN.md DESIGN.md TASKS.md | sort -n | tail -60
```

<details><summary>Result</summary>

```
      72 MOD-11-ratings/plan.md
      76 MOD-09-steel-box-tracking/plan.md
      80 MOD-11-ratings/test-cases.md
      81 MOD-09-steel-box-tracking/test-cases.md
      81 MOD-12-ops-alerts/plan.md
      83 MOD-04-trial-referral/test-cases.md
      83 TASKS.md
      85 MOD-02-cook-profile-menu/test-cases.md
      86 MOD-04-trial-referral/plan.md
      86 MOD-07-cook-unavailability-backup/plan.md
      86 MOD-12-ops-alerts/test-cases.md
      87 MOD-05-subscription-changes/plan.md
      87 MOD-05-subscription-changes/test-cases.md
      88 MOD-06-daily-orders-capacity/test-cases.md
      88 MOD-08-delivery-rider/test-cases.md
      88 MOD-10-service-failures-compensation/plan.md
      90 MOD-01-identity-accounts/plan.md
      90 MOD-01-identity-accounts/test-cases.md
      90 MOD-07-cook-unavailability-backup/test-cases.md
      91 MOD-02-cook-profile-menu/plan.md
      91 MOD-06-daily-orders-capacity/plan.md
      92 MOD-03-discovery-subscription/test-cases.md
      96 MOD-03-discovery-subscription/plan.md
      98 MOD-13-payments-payouts-reconciliation/plan.md
     102 MOD-10-service-failures-compensation/test-cases.md
… (cut; 56 lines in full)
```

</details>

🔧 **Bash** — Read ORD design

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && cat MOD-06-daily-orders-capacity/design.md
```

<details><summary>Result</summary>

```
# MOD-06 ORD — Daily Orders & Capacity Allocation: Design

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Owns the `meal` table (one lunch, one person, one working day) and its status machine. Every assignment of a meal to a cook, from any module, goes through one function, `tryAssign`, which checks capacity inside the same write transaction. A job locks meals at their cut-off; the cook then sees the final list with dietary notes and marks meals ready. A ranking score orders cooks for search and breaks ties for backup.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| ORD-WF-03 (Q-11a) | D-10: lock at 15 min before the cook starts cooking | Each meal stores `cutoff_at`; job locks when `now ≥ cutoff_at` |
| ORD-WF-02 step 1 (Q-12a) | D-11: late-cancelled meal not delivered, cook paid in full | `CANCELLED_LATE` counts as committed (the cook has bought for it) |
| Q-34, ORD-EC-04 | D-16: Mon–Fri; holidays not excluded | Meals on every Mon–Fri in the period |
| ORD-WF-06 step 3 (Q-27, part) | D-13: backup = **nearest** cook | Ranking orders search; for backup it is only a tie-breaker after distance |
| (design) | Payment hold (MOD-03) and ops ending a subscription | Two statuses added: `HELD`, `CANCELLED_BY_OPS` |

## 3. Interim Defaults
… (cut; 262 lines in full)
```

</details>

**🤖 Claude:**

Short update: the COOK fixes pass (87/90; 3 are web or later-slot skips). The slot 3 migrations are written. Next I'm building the real ORD core, then FIN ledger and payments, then SUB.

🔧 **Bash** — Read ORD plan and SUB design

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n 1,60p MOD-06-daily-orders-capacity/plan.md; cat MOD-03-discovery-subscription/design.md
```

<details><summary>Result</summary>

```
# MOD-06 ORD — Daily Orders & Capacity Allocation: Build Plan

| Field | Value |
|---|---|
| Module | MOD-06 · Code `ORD` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Own the `meal` table and its status machine. `ord.transition` is the only writer of `meal.status`; `ord.tryAssign` is the only way to put a meal on a cook, with the capacity count and the write in one `BEGIN IMMEDIATE`. Lock meals at cut-off, give the cook the final list with diet groups, record "ready", and rank cooks for search and backup tie-breaks.

Follows v0.3: lock at cook start − 15 min (D-10); `CANCELLED_LATE` counts as committed (D-11); Mon–Fri (D-16); backup picks the nearest cook and uses rank only as tie-break (D-13). Adds `HELD` and `CANCELLED_BY_OPS` (design 2).

**Split build:** ORD-T-01 to ORD-T-06 are built **with MOD-03** (SUB needs them to hold meals). The rest is built in this module's normal slot.

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-02 COOK | `capacityOn`, `cutoffAt`, `currentPrice`, cook status |
| MOD-03 SUB tables, PRM `trial` table | Foreign keys from `meal`: migrations 003 and 004 must exist before 005, so PRM-T-01 is pulled forward into the SUB slot |
… (cut; 304 lines in full)
```

</details>

🔧 **Bash** — Read SUB plan and test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n 20,96p MOD-03-discovery-subscription/plan.md; sed -n 1,92p MOD-03-discovery-subscription/test-cases.md
```

<details><summary>Result</summary>

```
| Needs | Why |
|---|---|
| MOD-01 IAM, MOD-02 COOK | Accounts, guards, `cook.service` (price, cut-off, diet match, active cooks) |
| **ORD-T-01 to ORD-T-06** (pulled forward) | `meal` table, `transition`, `tryAssign`, `holdMeal`, `confirmHeld`, `releaseHeld`, `spare`, diet snapshots |
| **FIN-T-01 to FIN-T-04** (pulled forward) | Ledger core, mock gateway, `fin.createPayment`, signed webhook, `fin.creditBalance` |
| CORE-T-09, CORE-T-10 | Working days, haversine |
| Stubs | `ord.rankScore` returns 0 until ORD-T-12; rating summary returns "New" until RAT-T-03 |

## 3. Build Order

1. Schema → 2. Addresses and diet → 3. Search and quote → 4. Subscribe with hold → 5. Activation, failure, expiry → 6. Groups → 7. Month end, renew, ops end → 8. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| SUB-T-01 | Migration `003_sub.sql`: `saved_address`, `dietary_need`, `dietary_note`, `subscription`, `subscription_member`, `subscription_purchase`, `group_invite` | `server/migrations/003_sub.sql` | design 4 | COOK-T-01 |
| SUB-T-02 | Settings `sub.searchRadiusKm = 5`, `sub.paymentHoldMinutes = 15`, `sub.renewOfferFromDay = 25` | `server/seed/settings.js` | Q-01, Q-40 defaults | CORE-T-04 |
| SUB-T-03 | Saved addresses CRUD with map pin, drop note, `reception_only`; delete refused while used by an active subscription | `modules/sub/routes.js`, `service.js`, `repo.js` | FR-42 (drop note), design 6 | SUB-T-01 |
| SUB-T-04 | `GET/PUT /me/diet`: fixed codes + note (max 200), `JAIN` implies `VEG`; publish `diet.changed` so ORD refreshes `HELD`/`SCHEDULED` snapshots | `service.js` | SUB-WF-03, SUB-RL-04, FR-05 | ORD-T-06 |
| SUB-T-05 | `GET /cooks/search?addressId=` or `lat,lng`: active cooks within radius; `distanceKm`, `mealPricePaise`, rating or "New", `spareNext5`, `dietMatch`, `menuPublished`; order by `ord.rankScore`, full cooks last | `service.js` | SUB-WF-01, FR-01, SUB-SEC-03 | COOK-T-04, ORD-T-05 |
| SUB-T-06 | `quote(cookId, members, startDate)` and `GET /subscriptions/quote`: first open day, calendar month end, working days, gross, credit used, due; 422 `NOT_WORKING_DAY` when 0 days | `modules/sub/quote.js` | SUB-WF-04 step 2, D-08, Q-41 | FIN-T-02 |
| SUB-T-07 | `POST /subscriptions`: validate members, radius, diet ack (422 `DIET_MISMATCH`), overlap (409 `DUPLICATE`); one `BEGIN IMMEDIATE` inserts subscription, members, purchase, and `ord.holdMeal` per member × day; any refusal rolls back → 409 `CAPACITY_FULL` with dates; amount always from the server | `service.js` | SUB-WF-04, SUB-RL-02, -03, SUB-EC-01, -02, SUB-SEC-04 | SUB-T-06, ORD-T-04 |
| SUB-T-08 | Payment hand-off: `due = 0` → activate at once; else `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` and return checkout data | `service.js` | SUB-WF-04 step 4 | FIN-T-04 |
| SUB-T-09 | `onPurchasePaid(purchaseId)`: one transaction → purchase `PAID`, subscription and members `ACTIVE`, `ord.confirmHeld`; publish `subscription.activated` | `servic
… (cut; 169 lines in full)
```

</details>

🔧 **Bash** — Read FIN design and plan

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && cat MOD-13-payments-payouts-reconciliation/design.md; sed -n 18,75p MOD-13-payments-payouts-reconciliation/plan.md
```

<details><summary>Result</summary>

```
# MOD-13 FIN — Payments, Payouts & Reconciliation: Design

| Field | Value |
|---|---|
| Module | MOD-13 · Code `FIN` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Every money movement is a **balanced double-entry transaction** in an append-only ledger, linked to its source (payment, meal, incident, referral, payout). Advance payments come in through a gateway adapter (a mock gateway until one is chosen). A daily job settles each meal's final outcome. A weekly job builds cook payouts from what each cook is owed, and finance marks them paid. A month-end report runs checks R-0 to R-8. They must all balance exactly.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| FIN-WF-02 step 1 (Q-02, Q-16a) | D-08 per meal × days; D-09 commission **on top**, cook gets 100% | Meal charge `M = P + K`, `K = 10% of P`; cook earns `P` |
| FIN-WF-02 step 3 (Q-12a) | D-11: cook paid in full for late cancellation | `CANCELLED_LATE` settles like a delivered meal |
| FIN-WF-02 step 4 (Q-19a, C-3) | D-19: customer pays original price; backup cook paid own price; Dabba absorbs difference | Backup line `BACKUP_DIFF = P − B` (Dabba's gain or cost) |
| FIN-RL-07 (Q-16b, C-4) | D-12: new price from next month | Meals carry frozen prices; nothing is re-priced |
| FIN-WF-03 step 2 (Q-24) | D-20: full refund of that meal | `COMPENSATION = M` |
| (new) | D-14: no backup → refund for that meal | `UNFULFILLED` → non-billable credit of `M` |

… (cut; 319 lines in full)
```

</details>

🔧 **Bash** — Read settings seed and core exports

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat seed/settings.js; grep -n "^export" src/core/calendar.js src/core/clock.js src/core/money.js src/core/settings.js src/core/notify.js src/core/jobs.js src/core/geo.js
```

<details><summary>Result</summary>

```
// Every setting key, with type, default, range and description (DESIGN.md Section 5).
// Each module adds its own keys here in its build slot; Ops edits them on OPS-S06.
// Keys are "<module>.<name>". Defaults that stand in for an open question are listed in
// DESIGN.md Section 9 (Interim Defaults Register).

export const SETTINGS = [
  // --- Core (DESIGN.md Section 2) ---
  {
    key: 'cutoff.minutesBeforeCooking',
    type: 'int',
    default: 15,
    min: 0,
    max: 240,
    description:
      "Meals for a day lock this many minutes before the cook's start time; a request at the cut-off is late (D-02, D-10)",
  },

  // --- MOD-01 IAM (IAM design Section 3) ---
  {
    key: 'iam.otpTtlSeconds',
    type: 'int',
    default: 300,
    min: 30,
    max: 3600,
    description:
… (cut; 152 lines in full)
```

</details>

🔧 **Bash** — Read jobs scheduler details

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 100,242p src/core/jobs.js; sed -n 110,135p src/core/calendar.js; cat src/modules/cook/jobs.js | head -40
```

<details><summary>Result</summary>

```
// Occurrences

/** Due occurrences of a schedule in the catch-up window, oldest first: [{ runKey, date, scheduledAt }]. */
export function dueOccurrences(job, at = clockNow()) {
  const s = job.schedule;
  const today = istDate(at);
  const out = [];
  const keep = (date) => !job.workingDaysOnly || isWorkingDay(date);

  if (s.everyMinutes) {
    const n = value(s.everyMinutes);
    const slot = Math.floor(istMinutesOfDay(at) / n) * n;
    const hhmm = `${String(Math.floor(slot / 60)).padStart(2, '0')}:${String(slot % 60).padStart(2, '0')}`;
    if (keep(today)) out.push({ runKey: `${job.name}:${today} ${hhmm}`, date: today, scheduledAt: istToUtc(today, hhmm) });
    return out;
  }

  for (let i = CATCH_UP_DAYS; i >= 0; i--) {
    const date = addDays(today, -i);
    let time;
    let key;
    if (s.daily) {
      time = value(s.daily);
      key = `${job.name}:${date}`;
    } else if (s.weekly) {
… (cut; 201 lines in full)
```

</details>

**🤖 Claude:**

Now the ORD core (ORD-T-02 to T-06): repo, status machine, capacity check and its wrappers, and meal creation.

🔧 **Bash** — Write ORD repo and status machine

```bash
mkdir -p "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord" "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/sub" "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord" && cat > repo.js <<'EOF'
// MOD-06 ORD repo: SQL for meal, meal_event and cook_rank (ORD design Section 4).
// Only status.js writes meal.status (ORD-RL-03); capacity.js inserts and moves meals.

import { db } from '../../core/db.js';

/** Statuses that use up a cook's capacity (ORD design 5.1). */
export const COMMITTED = ['HELD', 'SCHEDULED', 'LOCKED', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'CANCELLED_LATE'];
const COMMITTED_SQL = COMMITTED.map((s) => `'${s}'`).join(',');

export function mealById(id, conn = db()) {
  return conn.prepare('SELECT * FROM meal WHERE id = ?').get(id) ?? null;
}

export function mealByCode(date, code, conn = db()) {
  return conn.prepare('SELECT * FROM meal WHERE date = ? AND code = ?').get(date, code) ?? null;
}

export function mealOf(subscriberId, date, conn = db()) {
  return conn.prepare('SELECT * FROM meal WHERE subscriber_id = ? AND date = ?').get(subscriberId, date) ?? null;
}

export function countCommitted(cookId, date, conn = db()) {
  return conn
    .prepare(`SELECT COUNT(*) AS n FROM meal WHERE cook_id = ? AND date = ? AND status IN (${COMMITTED_SQL})`)
    .get(cookId, date).n;
}

/** [{ date, committed }] for every day ≥ fromDate with at least one committed meal. */
export function committedByDayFrom(cookId, fromDate, conn = db()) {
… (cut; 214 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write ORD meals and capacity

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord" && cat > meals.js <<'EOF'
// MOD-06 ORD meal details (ORD-T-06, ORD design 5.2, ORD-WF-01, SUB-RL-04): the box label code,
// the dietary snapshot the cook sees, and refreshing snapshots when a subscriber's needs change.
//
// Doc conflict (reported): design 4 says `code` is UNIQUE, design 5.2 builds it from a *daily*
// sequence. Built as UNIQUE (date, code) in 005_ord.sql.

import { nowIso } from '../../core/clock.js';
import { tx } from '../../core/db.js';
import { dietOf } from '../sub/repo.js';
import * as repo from './repo.js';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * 4-character cook code: the cook id scrambled (× 7919 mod 32^4, a one-to-one map) and written in
 * Crockford base32, so codes of neighbouring cooks don't look alike.
 */
export function cookCode(cookId) {
  let n = (cookId * 7919) % 32 ** 4;
  let s = '';
  for (let i = 0; i < 4; i++) {
    s = CROCKFORD[n % 32] + s;
    n = Math.floor(n / 32);
  }
  return s;
}

/** Next free code for a cook on a date: "D7K2-0142" (ORD design 5.2). */
export function nextCode(cookId, date, conn) {
… (cut; 218 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Check cutoffAt return type

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 140,162p src/core/calendar.js; sed -n 80,100p src/core/clock.js; grep -n "activeProfiles\|export function profileOf" -A6 src/modules/cook/repo.js | head -30
```

<details><summary>Result</summary>

```
/** Instant of an IST date + "HH:MM". */
export function at(date, time) {
  toUtcMidnight(date);
  return istToUtc(date, time);
}

/**
 * Cut-off instant for meals on `date` from a cook starting at `cookingStartTime`
 * ("HH:MM", IST): start − minutesBefore (D-02, D-10).
 */
export function cutoffAt(date, cookingStartTime, minutesBefore) {
  if (!Number.isInteger(minutesBefore) || minutesBefore < 0) throw new RangeError('minutesBefore must be ≥ 0');
  parseHhMm(cookingStartTime);
  return new Date(at(date, cookingStartTime).getTime() - minutesBefore * 60000);
}

/** A request at or after the cut-off is late. */
export function isAtOrAfterCutoff(cutoff, instant = now()) {
  return instant.getTime() >= cutoff.getTime();
}

export const calendar = {
  return s.getUTCHours() * 60 + s.getUTCMinutes();
}

… (cut; 58 lines in full)
```

</details>

**🤖 Claude:**

Now update COOK: add `isTakingOrders` and switch to the real ORD service.

🔧 **Bash** — Point COOK at real ORD capacity

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && python3 - <<'EOF'
p='cook/service.js'
s=open(p).read()
s=s.replace("import { ord } from '../ord/stub.js';","import { maxCommittedFrom } from '../ord/capacity.js';")
s=s.replace("const { peak, days } = ord.maxCommittedFrom(cookId, from);","const { peak, days } = maxCommittedFrom(cookId, from, conn);")
s=s.replace("""/** Published menu for a week, or null. */""","""/** True if the cook's profile is ACTIVE and their account is ACTIVE: ORD may put meals on them (ORD design 5.1). */
export function isTakingOrders(cookId, conn) {
  const p = repo.profileOf(cookId, conn);
  return Boolean(p && p.status === 'ACTIVE' && iam.userById(cookId)?.status === 'ACTIVE');
}

/** Published menu for a week, or null. */""")
s=s.replace("export const cook = { capacityOn, currentPrice, priceSplit, cutoffAt, dietMatches, menuFor, activeCooks, ensureProfile };",
"export const cook = { capacityOn, currentPrice, priceSplit, cutoffAt, startTimeOn, dietMatches, menuFor, activeCooks, ensureProfile, isTakingOrders, profileOf: (id, conn) => repo.profileOf(id, conn) };")
open(p,'w').write(s)
EOF
grep -n "userById" iam/service.js | head -5; grep -n "setStub\|stub" cook/cook.test.js
```

<details><summary>Result</summary>

```
40:  const u = repo.userById(id, conn);
107:  return { token: out.token, user: { ...toUserDto(repo.userById(out.userId)), app: 'CUSTOMER' } };
172:  return toUserDto(repo.userById(id));
216:  return toUserDto(repo.userById(id));
233:  userById: (id) => {
10:import { setStub } from '../ord/stub.js';
93:  setStub({ maxCommittedFrom: () => ({ peak: 5, days: [{ date: '2026-12-22', committed: 5 }] }) });
108:    setStub();
115:  setStub({ maxCommittedFrom: () => ({ peak: 5, days: [{ date: '2026-12-22', committed: 5 }] }) });
121:    setStub();
239:  setStub({ maxCommittedFrom: () => ({ peak: 2, days: [{ date: '2026-12-17', committed: 2 }] }) });
245:    setStub();
```

</details>

🔧 **Bash** — Read cook tests using stub

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && sed -n 1,30p cook/cook.test.js; sed -n 85,125p cook/cook.test.js; sed -n 230,250p cook/cook.test.js
```

<details><summary>Result</summary>

```
// MOD-02 COOK tests, from modules/MOD-02-cook-profile-menu/test-cases.md (COOK-TC-01 – TC-27).
// Clock: Wednesday 2026-12-16 10:00 IST unless stated; next week starts Monday 2026-12-21.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupTest, startHttp, factories, login } from '../../../test/harness.js';
import { db } from '../../core/db.js';
import * as bus from '../../core/bus.js';
import { distanceKm } from '../../core/geo.js';
import { modules } from '../index.js';
import { setStub } from '../ord/stub.js';
import * as service from './service.js';
import { runMenuDeadline } from './jobs.js';

const T0 = '2026-12-16 10:00';
const NEXT = '2026-12-21';
const t = setupTest({ now: T0 });
const http = await startHttp();
const api = (p) => `/api/v1${p}`;

const DAYS = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'].map((date, i) => ({
  date,
  dishName: `Dish ${i + 1}`,
  description: `Description ${i + 1}`,
}));

… (cut; 92 lines in full)
```

</details>

🔧 **Bash** — Write SUB repo

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/sub" && cat > repo.js <<'EOF'
// MOD-03 SUB repo: SQL for saved addresses, dietary needs, subscriptions, members, purchases and
// group invites (SUB design Section 4).

import { db } from '../../core/db.js';

// ---------------------------------------------------------------------------
// Saved addresses (FR-42). A deleted address is hidden (deleted_at) but kept, because meals and
// subscriptions refer to it.

export function addressesOf(userId, conn = db()) {
  return conn.prepare('SELECT * FROM saved_address WHERE user_id = ? AND deleted_at IS NULL ORDER BY id').all(userId);
}

export function addressById(id, conn = db()) {
  return conn.prepare('SELECT * FROM saved_address WHERE id = ?').get(id) ?? null;
}

export function insertAddress(a, conn = db()) {
  const { lastInsertRowid } = conn
    .prepare(
      `INSERT INTO saved_address (user_id, label, address, lat, lng, drop_note, reception_only, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(a.userId, a.label, a.address, a.lat, a.lng, a.dropNote ?? null, a.receptionOnly ? 1 : 0, a.at);
  return Number(lastInsertRowid);
}

export function updateAddress(id, a, conn = db()) {
  conn
… (cut; 259 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Check express version and config

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n '"express"\|"version"' package.json node_modules/express/package.json | head; cat src/config.js; cat src/modules/rat/stub.js
```

<details><summary>Result</summary>

```
package.json:3:  "version": "0.1.0",
package.json:20:    "express": "^5.3.0",
node_modules/express/package.json:2:  "name": "express",
node_modules/express/package.json:4:  "version": "5.3.0",
node_modules/express/package.json:23:    "express",
// Runtime configuration from environment variables, with development defaults.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: Number(process.env.PORT ?? 3000),
  dbPath: process.env.DABBA_DB ?? path.join(SERVER_ROOT, 'data', 'dabba.sqlite'),
  // Outside the web root; files are served only through GET /api/v1/uploads/:id.
  uploadDir: process.env.DABBA_UPLOAD_DIR ?? path.join(SERVER_ROOT, 'data', 'uploads'),
  webDist: process.env.DABBA_WEB_DIST ?? path.join(SERVER_ROOT, '..', 'web', 'dist'),
  runJobs: process.env.DABBA_JOBS !== 'off',
};

export default config;
// TEMPORARY STUB (PLAN.md Section 4): "Rating summary returns New", used by the cook page
// (COOK-T-11) and SUB search. Removed by RAT-T-03 (slot 12), which returns real averages.

… (cut; 32 lines in full)
```

</details>

**🤖 Claude:**

Writing the ORD service object, the FIN ledger, the mock gateway and payments.

🔧 **Bash** — Write ORD service and payment gateway

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && rm modules/ord/stub.js && cat > modules/ord/service.js <<'EOF'
// MOD-06 ORD service object for other modules (ORD design 5.1). Status writes go through
// transition(); meals go onto a cook only through tryAssign() and its wrappers.

import * as capacity from './capacity.js';
import { transition, canMove, FINAL } from './status.js';
import { refreshDietSnapshots } from './meals.js';
import * as repo from './repo.js';

/**
 * Ranking score for search order (ORD-WF-06). TEMPORARY STUB (PLAN.md Section 4): returns 0 until
 * ORD-T-12 (slot 5) builds rank.js.
 */
let rankImpl = () => 0;
export function setRankScore(fn) {
  rankImpl = fn ?? (() => 0);
}
export const rankScore = (cookId) => rankImpl(cookId);

export const ord = {
  transition,
  canMove,
  FINAL,
  tryAssign: capacity.tryAssign,
  holdMeal: capacity.holdMeal,
  confirmHeld: capacity.confirmHeld,
  releaseHeld: capacity.releaseHeld,
  assignMeal: capacity.assignMeal,
  reschedule: capacity.reschedule,
  moveToCook: capacity.moveToCook,
… (cut; 150 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write FIN ledger core

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && cat > ledger.js <<'EOF'
// MOD-13 FIN ledger core (FIN-T-02, FIN design 4, 4.1, 5.6; FIN-RL-04, -05, -06, FIN-SEC-06, -07).
// Every money movement is one balanced transaction: lines sum to 0 (debit > 0, credit < 0).
// The same idempotency key returns the first transaction, so a retry never posts twice.
// ledger_txn and ledger_line are insert-only (triggers from 013_fin.sql).

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { assertPaise } from '../../core/money.js';

export const ACCOUNTS = Object.freeze([
  'CASH', 'SUB_ADVANCE', 'SUB_CREDIT', 'COOK_PAYABLE', 'REV_COMMISSION', 'BACKUP_DIFF',
  'EXP_COMPENSATION', 'EXP_TRIAL', 'EXP_REFERRAL', 'EXP_FAILED_MEAL', 'REC_FAULT',
]);
/** Accounts kept per party (subscriber or cook). */
export const PARTY_ACCOUNTS = Object.freeze(['SUB_ADVANCE', 'SUB_CREDIT', 'COOK_PAYABLE']);

/**
 * Post a transaction. { type, sourceType, sourceId, lines: [{ account, partyId, amountPaise }],
 * idempotencyKey, createdBy, reversalOf }. Zero lines are dropped. Returns the txn id.
 */
export function post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy = null, reversalOf = null }, conn) {
  if (!idempotencyKey) throw new Error('ledger.post needs an idempotency key (FIN-SEC-07)');
  const kept = lines.filter((l) => l.amountPaise !== 0);
  let total = 0;
  for (const l of kept) {
    if (!ACCOUNTS.includes(l.account)) throw new Error(`Unknown ledger account ${l.account}`);
    assertPaise(l.amountPaise, `${l.account} amount`);
    if (PARTY_ACCOUNTS.includes(l.account) && !l.partyId) throw new Error(`${l.account} needs a party`);
    total += l.amountPaise;
… (cut; 114 lines in full)
```

<details><summary>Result</summary>

```
(Bash completed with no output)
```

</details>

🔧 **Edit** `server/src/modules/fin/ledger.js`

🔧 **Edit** `server/src/modules/fin/ledger.js`

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin/ledger.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// MOD-13 FIN ledger core (FIN-T-02, FIN design 4, 4.1, 5.6; FIN-RL-04, -05, -06, FIN-SEC-06, -07).
2	// Every money movement is one balanced transaction: lines sum to 0 (debit > 0, credit < 0).
3	// The same idempotency key returns the first transaction, so a retry never posts twice.
...
91	  const gross = purchase.gross_paise;
92	  const credit = purchase.credit_applied_paise;
93	  const cash = cashPaise ?? purchase.due_paise;
[your edit]
95	  return post(
96	    {
97	      type: 'ADVANCE',
```

</details>

<details><summary>Result</summary>

```
The file /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin/ledger.js has been updated successfully.

You may not have seen this part of the file. Its first lines and the lines around your edit:
1	// MOD-13 FIN ledger core (FIN-T-02, FIN design 4, 4.1, 5.6; FIN-RL-04, -05, -06, FIN-SEC-06, -07).
2	// Every money movement is one balanced transaction: lines sum to 0 (debit > 0, credit < 0).
3	// The same idempotency key returns the first transaction, so a retry never posts twice.
...
105	      ],
106	    },
107	    conn,
[your edit]
109	}
110	
111	export const ledger = { post, balance, creditBalance, txnById, txnByKey, txnsBySource, postAdvance };
```

</details>

🔧 **Bash** — Write SUB purchase lifecycle and FIN payments

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && cat > sub/purchase.js <<'EOF'
// MOD-03 SUB purchase lifecycle (SUB-T-09, SUB-T-10, SUB design 5.3 – 5.4; SUB-WF-04 steps 4–6,
// SUB-AC-04, SUB-EC-04). A purchase holds capacity as HELD meals; only MOD-13's verified gateway
// callback (or credit covering the whole amount) activates it; failure or expiry releases the hold.

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { ord } from '../ord/service.js';
import { postAdvance, creditBalance } from '../fin/ledger.js';
import * as repo from './repo.js';

export const purchaseById = (id, conn) => repo.purchaseById(id, conn);

/** Owner of the subscription a purchase belongs to. */
export function ownerOfPurchase(purchaseId, conn) {
  const p = repo.purchaseById(purchaseId, conn);
  return p ? repo.subscriptionById(p.subscription_id, conn)?.owner_id ?? null : null;
}

/** Credit the owner can still use: balance less what PENDING purchases have set aside (Q-13). */
export function availableCredit(ownerId, conn) {
  return Math.max(0, creditBalance(ownerId, conn) - repo.pendingCredit(ownerId, conn));
}

/**
 * Hold one meal per member per working day (SUB design 5.3 step 3). Every day is tried, so the
 * refusal lists every full date; any refusal throws and the caller's transaction rolls back
… (cut; 325 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Move late-success handling out of webhook tx

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && python3 - <<'EOF'
p='fin/payments.js'
s=open(p).read()
old=s[s.index("  if (purchase.status === 'PAID') return { alreadyDone: true };"):s.index("/**\n * Full gateway refund")]
new="""  if (purchase.status === 'PAID') return { alreadyDone: true };
  // Late success (FIN-T-05): handled after this transaction commits, in its own transactions.
  after.push(() => lateSuccess(payment.id, event));
  return { late: true };
}

/**
 * The hold was released before the money arrived. Hold every meal again and activate; if any day is
 * now full, refund the payment in full and tell the subscriber (SUB design 5.4 "Late success").
 */
function lateSuccess(paymentId, event) {
  const payment = paymentById(paymentId);
  try {
    purchases.reholdAndActivate(payment.purchase_id, { paymentId, cashPaise: payment.amount_paise });
  } catch (err) {
    if (!err.code) throw err;
    tx.immediate((c) => refundInFull(c, payment, event, purchases.purchaseById(payment.purchase_id, c)));
    publish('payment.lateRefunded', { paymentId, purchaseId: payment.purchase_id, reason: err.code });
  }
}

"""
s=s.replace(old,new)
open(p,'w').write(s)
EOF
grep -n "lateSuccess\|SAVEPOINT" fin/payments.js
```

<details><summary>Result</summary>

```
109:  after.push(() => lateSuccess(payment.id, event));
117:function lateSuccess(paymentId, event) {
```

</details>

🔧 **Bash** — Write FIN routes and module object

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && python3 - <<'EOF'
p='app.js'
s=open(p).read()
s=s.replace("  api.use(express.json({ limit: '100kb' }));","""  // rawBody: the exact bytes, so a payment gateway's signature can be checked (FIN design 5.1).
  api.use(express.json({ limit: '100kb', verify: (req, res, buf) => void (req.rawBody = buf) }));""")
open(p,'w').write(s)
EOF
cat > modules/fin/routes.js <<'EOF'
// MOD-13 FIN routes (FIN design Section 6). Slot 3: the gateway webhook, payment status for the
// app's "Confirming payment…" screen, and the mock gateway's checkout page (FIN-T-03, FIN-T-04).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { mockGateway } from '../../core/payments/index.js';
import * as payments from './payments.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const rupees = (p) => `₹${(p / 100).toFixed(2)}`;

function mockPage(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:420px;margin:48px auto;padding:0 16px}
button{font-size:1rem;padding:10px 20px;margin-right:8px;border-radius:6px;border:1px solid #888;cursor:pointer}
.pay{background:#1a7f37;color:#fff;border-color:#1a7f37}.note{color:#666;font-size:.9rem}</style></head>
<body><h1>${esc(title)}</h1>${body}</body></html>`;
}

export function finRoutes() {
… (cut; 98 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

**🤖 Claude:**

ORD core, the FIN ledger, the mock gateway and the payment webhook are written. Now the SUB service: quote, subscribe, groups, routes and jobs.

🔧 **Bash** — Write SUB quote

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/sub" && cat > quote.js <<'EOF'
// MOD-03 SUB price quote (SUB-T-06, SUB design 5.2; SUB-WF-04 step 2, D-08, D-09, D-16, Q-41 default).
// amount = members × working days × meal price, where meal price = cook price + commission.
// Start = the first working day whose cut-off has not passed (or the start date asked for, if later);
// the period runs to the end of that calendar month.

import { now } from '../../core/clock.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { cook } from '../cook/service.js';
import { availableCredit } from './purchase.js';

/** First working day ≥ today whose cut-off for this cook is still ahead. */
export function firstOpenDay(cookId) {
  let d = calendar.onOrNextWorkingDay(calendar.today());
  while (calendar.isAtOrAfterCutoff(cook.cutoffAt(cookId, d), now())) d = calendar.nextWorkingDay(d);
  return d;
}

/** Start, end and working days of the period beginning on or after `startDate` (Q-41: calendar month). */
export function period(cookId, startDate) {
  const open = firstOpenDay(cookId);
  const start = startDate && startDate > open ? startDate : open;
  const { last: end } = calendar.monthBounds(start);
  const days = calendar.workingDays(start, end);
  if (!days.length) throw fail('NOT_WORKING_DAY', 'There are no working days left in that month', { startDate: start, endDate: end });
  return { startDate: days[0], endDate: end, periodMonth: calendar.monthOf(start), days };
}

/**
… (cut; 58 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Check IAM service export and phone helper

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && sed -n 225,260p modules/iam/service.js; cat core/phone.js | sed -n 1,35p; grep -n "sha256" modules/iam/otp.js | head -3
```

<details><summary>Result</summary>

```
    return { ended: sessions.endAllFor(id, 'OPS_REVOKED', conn) };
  });
}

// ---------------------------------------------------------------------------
// Service object for other modules (MOD-04 reads identity keys for the trial check).

export const iam = {
  userById: (id) => {
    const u = repo.userById(id);
    return u ? toUserDto(u) : null;
  },
  identityKeysOf: (userId) => repo.identityKeysOf(userId).map((k) => ({ kind: k.kind, valueHash: k.value_hash })),
  /** Store a PAYMENT key: the gateway's token fingerprint, hashed (IAM-SEC-08). Used by FIN/PRM. */
  addPaymentKey: (userId, fingerprint) => tx.immediate((conn) => addKey(userId, 'PAYMENT', fingerprint, conn)),
  createStaff,
  deactivate,
  revokeSessions,
};

export default iam;
// core/phone.js: phone numbers in E.164 (IAM design Section 4; IAM-T-02).
// The phone number is the login identifier (Q-36 default) and a trial identity key
// (Q-07 default), so every module stores and compares it in one form: "+<digits>".
//
… (cut; 58 lines in full)
```

</details>

🔧 **Bash** — Write SUB service

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/sub" && cat > service.js <<'EOF'
// MOD-03 SUB service: addresses, dietary needs, search, subscribe, my subscriptions, renew and
// ops end (SUB design Sections 5–7; spec SUB-WF-01 – WF-07). v0.3: per-meal price × working days
// (D-08), 10% on top (D-09), price frozen per subscription and renewals at the current price (D-12),
// Mon–Fri (D-16), lunch only (D-07: there is no meal-type field anywhere, SUB-AC-08).

import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { distanceKm } from '../../core/geo.js';
import { iam } from '../iam/service.js';
import { cook } from '../cook/service.js';
import { ord } from '../ord/service.js';
import { createPayment } from '../fin/payments.js';
import { ratingSummary } from '../rat/stub.js';
import { quote, period } from './quote.js';
import { holdMeals, onPurchasePaid, availableCredit } from './purchase.js';
import * as repo from './repo.js';

const bad = (field, issue) => new AppError('VALIDATION', 400, { problems: [{ field, issue }] });

// ---------------------------------------------------------------------------
// Saved addresses (SUB-T-03, FR-42)

const addressDto = (a) => ({
  id: a.id,
  label: a.label,
… (cut; 494 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write SUB groups, jobs, routes; register modules

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/sub" && cat > groups.js <<'EOF'
// MOD-03 SUB group invites (SUB-T-11, SUB design 5.5, SUB-WF-05, SUB-SEC-05, Q-04 default).
// A token is 32 random bytes, stored only as its SHA-256, valid 72 hours, single use. The invite
// is for one phone number: only the person signed in with that number can accept it.

import crypto from 'node:crypto';
import { tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { AppError, fail } from '../../core/errors.js';
import { normalizePhone } from '../../core/phone.js';
import { iam } from '../iam/service.js';
import * as repo from './repo.js';

export const INVITE_HOURS = 72;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function createInvite(ownerId, { phone }) {
  const normal = normalizePhone(phone);
  if (!normal) throw new AppError('VALIDATION', 400, { problems: [{ field: 'phone', issue: 'not a valid phone number' }] });
  if (normal === iam.userById(ownerId)?.phone) throw new AppError('VALIDATION', 400, { problems: [{ field: 'phone', issue: 'that is your own number' }] });
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(now().getTime() + INVITE_HOURS * 3600_000).toISOString();
  tx.immediate((c) => repo.insertInvite({ ownerId, phone: normal, tokenHash: sha256(token), expiresAt }, c));
  return { link: `/customer/join/${token}`, token, phone: normal, expiresAt };
}

/** Unknown, expired, used or someone else's invite → 404 (SUB-TC-29: no hint which). */
export function acceptInvite(userId, token) {
  const user = iam.userById(userId);
  return tx.immediate((c) => {
… (cut; 199 lines in full)
```

<details><summary>Result</summary>

```
86:  r.get('/cooks/:id', auth(), guard('SUBSCRIBER', 'OPS'), (req, res, next) => (/^\d+$/.test(req.params.id) ? next() : next('route')), (req, res) => res.json(service.publicProfile(idParam(req), { from: fromPoint(req) })));
```

</details>

🔧 **Bash** — Check settings enum format

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 40,95p src/core/settings.js
```

<details><summary>Result</summary>

```
    case 'int':
      if (!Number.isInteger(value)) return 'must be a whole number';
      break;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) return 'must be a number';
      break;
    case 'bool':
      if (typeof value !== 'boolean') return 'must be true or false';
      return null;
    case 'string':
      if (typeof value !== 'string') return 'must be text';
      if (def.pattern && !new RegExp(def.pattern).test(value)) return 'wrong format';
      break;
    case 'time':
      try {
        parseHhMm(value);
      } catch {
        return 'must be a time HH:MM';
      }
      return null;
    case 'enum':
      if (!def.values?.includes(value)) return `must be one of ${def.values?.join(', ')}`;
      return null;
    case 'list':
      if (!Array.isArray(value)) return 'must be a list';
… (cut; 56 lines in full)
```

</details>

🔧 **Bash** — Add settings and run tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='seed/settings.js'
s=open(p).read()
add='''
  // --- MOD-03 SUB (SUB design Section 3, 7) ---
  {
    key: 'sub.searchRadiusKm',
    type: 'number',
    default: 5,
    min: 0.5,
    max: 50,
    description: "Search shows active cooks within this straight-line distance (km) of the delivery address; a subscription's address must be within it (Until Q-01 is answered)",
  },
  {
    key: 'sub.paymentHoldMinutes',
    type: 'int',
    default: 15,
    min: 1,
    max: 120,
    description: 'Meals of an unpaid purchase hold the cook\\'s capacity for this many minutes; then the hold is released and the purchase expires (SUB design 5.3)',
  },
  {
    key: 'sub.renewOfferFromDay',
    type: 'int',
    default: 25,
    min: 1,
    max: 28,
    description: '"Renew for next month" is offered from this day of the month; there is no auto-renew (Until Q-40 is answered)',
  },
'''
… (cut; 44 lines in full)
```

<details><summary>Result</summary>

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord/stub.js' imported from /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/cook/cook.test.js
✖ src/modules/cook/cook.test.js (249.348314ms)
ℹ pass 61
ℹ fail 1
ℹ skipped 1
✖ failing tests:
✖ src/modules/cook/cook.test.js (249.348314ms)
```

</details>

**🤖 Claude:**

The SUB service, routes and settings are in. Next: test factories for addresses, meals and subscriptions, and moving the COOK tests from the old stub onto real meals.

🔧 **Bash** — Add factories, fix COOK tests, run tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat >> test/harness.js <<'EOF'

// SUB: a saved address for a subscriber. overrides: { userId (required), lat, lng, label, address,
// receptionOnly, dropNote }. Returns the address row's id and fields.
factories.define('address', (o, { seq }) => {
  if (!o.userId) throw new Error('address factory needs userId');
  const id = tx.immediate((conn) =>
    subRepo.insertAddress(
      {
        userId: o.userId,
        label: o.label ?? `Office ${seq}`,
        address: o.address ?? `Desk ${seq}, Pune`,
        lat: o.lat ?? 18.5204,
        lng: o.lng ?? 73.8567,
        dropNote: o.dropNote ?? null,
        receptionOnly: o.receptionOnly ?? false,
        at: nowIso(),
      },
      conn,
    ),
  );
  return { id, ...subRepo.addressById(id) };
});

// ORD: one meal row as a fixture (state set-up for tests, not the purchase path).
// overrides: { cookId (required), date (required), status = 'SCHEDULED', subscriberId, addressId,
//   subscriptionId, trialId, cookPricePaise }. Makes a subscriber and address when not given.
factories.define('meal', (o) => {
  if (!o.cookId || !o.date) throw new Error('meal factory needs cookId and date');
  const subscriberId = o.subscriberId ?? factories.build('user', { role: 'SUBSCRIBER' }).id;
… (cut; 117 lines in full)
```

<details><summary>Result</summary>

```
ℹ pass 87
ℹ fail 0
ℹ skipped 3
```

</details>

**🤖 Claude:**

All 87 pass. Now the tests for the two COOK review fixes, then `sub.test.js`.

🔧 **Bash** — Check cook test helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "async function tokenOf\|const tokenOf" -A4 src/modules/cook/cook.test.js | head; tail -5 src/modules/cook/cook.test.js
```

<details><summary>Result</summary>

```
31:const tokenOf = async (u) => (await login(http, u)).token;
32-const cook1Token = await tokenOf(cook1);
33-const cook2Token = await tokenOf(cook2);
34-const subToken = await tokenOf(sub1);
35-
  off();
  assert.equal(out.weekStart, NEXT);
  assert.ok(seen.some((p) => p.cookId === c.id), 'cook without a published menu');
  assert.ok(!seen.some((p) => p.cookId === cook1.id), 'cook1 published');
});
```

</details>

🔧 **Bash** — Add COOK review fix tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat >> src/modules/cook/cook.test.js <<'EOF'

test('COOK extra (review SC-01): clearing the location takes a live cook out of search', async () => {
  const c = factories.build('cook');
  const token = await tokenOf(c);
  assert.ok(service.activeCooks().some((x) => x.cookId === c.id));
  const r = await http.put(api('/cook/profile'), { token, body: { lat: null, lng: null } });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'INACTIVE');
  assert.deepEqual(r.body.activationMissing, ['LOCATION']);
  assert.ok(!service.activeCooks().some((x) => x.cookId === c.id));
  // Putting the pin back completes the profile again and it goes live (design 5.2).
  const back = await http.put(api('/cook/profile'), { token, body: { lat: 18.5, lng: 73.8 } });
  assert.equal(back.body.status, 'ACTIVE');
});

test("COOK extra (review SC-02): a start-time change applies from tomorrow; today's cut-off never moves", async () => {
  const c = factories.build('cook', { cookingStartTime: '11:00' });
  const token = await tokenOf(c);
  const before = service.cutoffAt(c.id, '2026-12-16').toISOString();
  const seen = [];
  const off = bus.on('cook.startTimeChanged', (e) => seen.push(e.payload));
  const r = await http.put(api('/cook/profile'), { token, body: { cookingStartTime: '09:00' } });
  off();
  assert.equal(r.status, 200);
  assert.equal(r.body.startTimeFrom, '2026-12-17');
  // Today (Wed 16 Dec, clock 10:00): still 10:45, not 08:45 (which has passed).
  assert.equal(service.cutoffAt(c.id, '2026-12-16').toISOString(), before);
  assert.equal(service.cutoffAt(c.id, '2026-12-17').toISOString(), '2026-12-17T03:15:00.000Z'); // 08:45 IST
  assert.deepEqual(seen, [{ cookId: c.id, fromDate: '2026-12-17' }]);
… (cut; 33 lines in full)
```

<details><summary>Result</summary>

```
ℹ pass 28
ℹ fail 0
```

</details>

🔧 **Write** `server/src/modules/sub/sub.test.js` (471 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/sub/sub.test.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Run SUB tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && DABBA_LOG_ERRORS=1 node --test src/modules/sub/sub.test.js 2>&1 | grep -E "✖|ℹ (pass|fail)|AssertionError|Error:|expected|actual|at .*sub\.test" | head -50
```

<details><summary>Result</summary>

```
✖ SUB-TC-17 Hold expires (30.139044ms)
✖ SUB-TC-22 Ops ends a subscription (23.251551ms)
✖ SUB-TC-24 Address in use cannot be deleted (1.681856ms)
✖ SUB-TC-26 Group member sees the group subscription (9.748188ms)
✖ SUB-TC-27 Amount from the app ignored (11.402231ms)
ℹ pass 24
ℹ fail 5
✖ failing tests:
test at src/modules/sub/sub.test.js:270:1
✖ SUB-TC-17 Hold expires (30.139044ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
      at TestContext.<anonymous> (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/sub.test.js:283:10)
    actual: 6,
    expected: 8,
test at src/modules/sub/sub.test.js:364:1
✖ SUB-TC-22 Ops ends a subscription (23.251551ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
      at TestContext.<anonymous> (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/sub.test.js:374:12)
    actual: 401,
    expected: 200,
test at src/modules/sub/sub.test.js:393:1
✖ SUB-TC-24 Address in use cannot be deleted (1.681856ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
      at TestContext.<anonymous> (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/sub.test.js:395:10)
    actual: 204,
… (cut; 37 lines in full)
```

</details>

🔧 **Bash** — Fix SUB test set-up and rerun

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/sub/sub.test.js'
s=open(p).read()
s=s.replace("priceRupees: 100, mealsPerDay: 10, capabilities","priceRupees: 100, mealsPerDay: 50, capabilities")
s=s.replace("assert.equal(row.spareNext5, 10);","assert.equal(row.spareNext5, 50);")
s=s.replace("""  const u = await subscriber();
  const before = ord.committed(cookNear.id, '2027-01-06');
  const s = await subscribe(u, { cookId: cookNear.id });
  t.clock.set('2027-01-04 10:14');""","""  const u = await subscriber();
  // Holds of other tests made at 10:00 expire at the same time; leave them out of the count.
  const heldNow = countMeals("cook_id = ? AND date = '2027-01-06' AND status = 'HELD'", cookNear.id);
  const before = ord.committed(cookNear.id, '2027-01-06') - heldNow;
  const s = await subscribe(u, { cookId: cookNear.id });
  t.clock.set('2027-01-04 10:14');""")
s=s.replace("""  const ops = factories.build('user', { role: 'OPS' });
  const opsToken = await tokenOf(ops);
  const owner""","""  const ops = factories.build('user', { role: 'OPS' });
  const owner""")
s=s.replace("""    t.clock.set('2027-01-13 08:00'); // before the 08:45 cut-off of 13 Jan
""","""    t.clock.set('2027-01-13 08:00'); // before the 08:45 cut-off of 13 Jan
    const opsToken = await tokenOf(ops); // ops sessions last 12 hours
""")
s=s.replace("""test('SUB-TC-24 Address in use cannot be deleted', async () => {
  const r = await http.delete(api(`/me/addresses/${sub1.addressId}`), { token: sub1.token });""","""test('SUB-TC-24 Address in use cannot be deleted', async () => {
  const s = await subscribe(sub2, { cookId: cookNear.id });
  assert.equal(s.status, 201);
  const r = await http.delete(api(`/me/addresses/${sub2.addressId}`), { token: sub2.token });""")
open(p,'w').write(s)
EOF
node --test src/modules/sub/sub.test.js 2>&1 | grep -E "✖|ℹ (pass|fail)|AssertionError|Error:|expected|actual|at .*sub\.test" | head -30
```

<details><summary>Result</summary>

```
ℹ pass 29
ℹ fail 0
```

</details>

**🤖 Claude:**

SUB tests pass (29 plus 1 todo). Next: seed data, then the customer and ops screens.

🔧 **Bash** — Read seed runner and cook seed

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat seed/index.js; sed -n 1,40p seed/cook.js; grep -n "SUBSCRIBER" seed/iam.js | head -12
```

<details><summary>Result</summary>

```
// `npm run seed` builds the development data set; `npm run seed:reset` starts from an empty database.
//
// Steps run in build order. Each module adds its step in its slot (for example IAM-T-16
// adds seed/iam.js: 1 ops, 1 finance, 3 cooks, 2 riders, 10 subscribers).

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bootstrap } from '../src/bootstrap.js';
import { closeDb } from '../src/core/db.js';
import { writeDefaults } from '../src/core/settings.js';
import { config } from '../src/config.js';
import { seedIam } from './iam.js';
import { seedCook } from './cook.js';

const STEPS = [
  {
    name: 'settings',
    run: () => {
      const written = writeDefaults();
      return `${written.length} default(s) written`;
    },
  },
  { name: 'iam', run: seedIam },
  { name: 'cook', run: seedCook },
];
… (cut; 82 lines in full)
```

</details>

🔧 **Bash** — Write SUB seed and run on scratch DB

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat > seed/sub.js <<'EOF'
// Seed step for MOD-03 SUB (SUB-T-16): addresses and dietary needs for the 10 subscribers, and 6
// active subscriptions for this month (one a group of 3), bought through the real path (quote,
// hold, then activation as if the gateway had confirmed). Running it again adds nothing.

import crypto from 'node:crypto';
import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import { AppError } from '../src/core/errors.js';
import * as iamRepo from '../src/modules/iam/repo.js';
import * as repo from '../src/modules/sub/repo.js';
import * as service from '../src/modules/sub/service.js';
import { onPurchasePaid } from '../src/modules/sub/purchase.js';
import { SEED_USERS } from './iam.js';

// Offices near the seeded kitchens (Kothrud, Baner, Viman Nagar), all within 5 km.
const PLACES = [
  { label: 'Office', address: 'Karve Road office, Kothrud', lat: 18.5018, lng: 73.8256, near: 0 },
  { label: 'Office', address: 'Westend Mall offices, Aundh', lat: 18.5615, lng: 73.8077, near: 1 },
  { label: 'Office', address: 'Phoenix Marketcity offices, Viman Nagar', lat: 18.5622, lng: 73.9167, near: 2 },
];
const DIETS = [['JAIN'], [], ['PEANUT'], ['VEG'], [], [], ['EGG'], [], ['PEANUT'], []];

// [owner index, member indexes, kitchen index]
const SUBSCRIPTIONS = [
  [0, [1, 2], 0], // group of 3 with the Kothrud cook
  [3, [], 1],
  [4, [], 1],
  [5, [], 2],
  [6, [], 1],
… (cut; 84 lines in full)
```

<details><summary>Result</summary>

```
14:export function userByPhone(phone, conn = db()) {
    at file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/seed/index.js:40:3
    at ModuleJob.run (node:internal/modules/esm/module_job:437:25)
    at async node:internal/modules/esm/loader:639:26
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:101:5)

Node.js v24.15.0
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:101:5)

Node.js v24.15.0
```

</details>

🔧 **Bash** — Show seed error

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && DABBA_DB=/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite node seed/index.js --reset 2>&1 | grep -v "^    at" | head -20
```

<details><summary>Result</summary>

```
Removed /private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite
migrated 000_core.sql
migrated 001_iam.sql
migrated 002_cook.sql
migrated 003_sub.sql
migrated 004_prm.sql
migrated 005_ord.sql
migrated 013_fin.sql
seed settings: 10 default(s) written
seed iam: 17 user(s) added (ops login: +919800000001)
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/seed/sub.js:35
  const cooks = SEED_USERS.cooks.map((u) => iamRepo.userByPhone(u.phone));
                                 ^

TypeError: Cannot read properties of undefined (reading 'map')

Node.js v24.15.0
```

</details>

🔧 **Bash** — Check SEED_USERS shape

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 1,30p seed/iam.js; grep -n "SEED_USERS" seed/cook.js
```

<details><summary>Result</summary>

```
// Seed step for MOD-01 IAM (IAM-T-16, Q-37 default: the first ops user comes from the seed).
// 1 OPS, 1 FINANCE, 3 COOK, 2 RIDER, 10 SUBSCRIBER accounts. Running it again adds nothing.
// Log in with the phone number; the one-time code is printed to the server log (Q-36 default).

import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import * as repo from '../src/modules/iam/repo.js';
import { createStaff } from '../src/modules/iam/service.js';
import { sha256 } from '../src/modules/iam/otp.js';

const phone = (n) => `+9198000000${String(n).padStart(2, '0')}`;

export const SEED_USERS = {
  ops: { role: 'OPS', name: 'Asha Ops', phone: phone(1) },
  staff: [
    { role: 'FINANCE', name: 'Farhan Finance', phone: phone(2) },
    { role: 'COOK', name: 'Kamala Cook', phone: phone(3) },
    { role: 'COOK', name: 'Meena Cook', phone: phone(4) },
    { role: 'COOK', name: 'Sunita Cook', phone: phone(5) },
    { role: 'RIDER', name: 'Ravi Rider', phone: phone(6) },
    { role: 'RIDER', name: 'Rohit Rider', phone: phone(7) },
  ],
  subscribers: Array.from({ length: 10 }, (_, i) => ({ role: 'SUBSCRIBER', name: `Subscriber ${i + 1}`, phone: phone(10 + i) })),
};

… (cut; 32 lines in full)
```

</details>

🔧 **Bash** — Fix seed and run twice

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -i '' "s/  const cooks = SEED_USERS.cooks.map((u) => iamRepo.userByPhone(u.phone));/  const cooks = SEED_USERS.staff.filter((u) => u.role === 'COOK').map((u) => iamRepo.userByPhone(u.phone));/; s/  let added = 0;\n//" seed/sub.js && sed -i '' 's/return `${added + subs.length} subscriber/return `${subs.length} subscriber/; /^  let added = 0;$/d' seed/sub.js && DB=/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite; DABBA_DB=$DB node seed/index.js --reset 2>&1 | grep -v "^    at" | tail -4; DABBA_DB=$DB node seed/index.js 2>&1 | tail -2; sqlite3 $DB "select status, count(*) from subscription group by 1; select status, count(*) from meal group by 1; select type, count(*) from ledger_txn group by 1;"
```

<details><summary>Result</summary>

```
  }
}

Node.js v24.15.0

Node.js v24.15.0
ACTIVE|1
SCHEDULED|33
ADVANCE|1
```

</details>

🔧 **Bash** — Show seed error

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && DB=/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite; DABBA_DB=$DB node seed/index.js --reset 2>&1 | grep -v "^    at" | tail -12
```

<details><summary>Result</summary>

```
  status: 400,
  details: {
    problems: [
      {
        field: 'addressId',
        issue: 'this address is 7.6 km from the cook; the limit is 5 km'
      }
    ]
  }
}

Node.js v24.15.0
```

</details>

**🤖 Claude:**

Fixing the seed: each subscriber's address now goes near the kitchen they subscribe to.

🔧 **Bash** — Rerun seed twice on scratch DB

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='seed/sub.js'
s=open(p).read()
s=s.replace("const DIETS = [","// Kitchen each subscriber eats from (their address is near it).\nconst KITCHEN_OF = [0, 0, 0, 1, 1, 2, 1, 2, 0, 1];\nconst DIETS = [")
s=s.replace("const place = PLACES[i % PLACES.length];","const place = PLACES[KITCHEN_OF[i]];")
s=s.replace("{ userId: u.id, ...place, dropNote","{ userId: u.id, label: place.label, address: place.address, lat: place.lat, lng: place.lng, dropNote")
open(p,'w').write(s)
EOF
DB=/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite; DABBA_DB=$DB node seed/index.js --reset 2>&1 | grep -v "^    at" | tail -2; DABBA_DB=$DB node seed/index.js 2>&1 | tail -2; sqlite3 $DB "select status, count(*) from subscription group by 1; select count(*) from subscription_member; select status, count(*) from meal group by 1; select type, count(*) from ledger_txn group by 1;"
```

<details><summary>Result</summary>

```
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
seed sub: 10 subscriber profile(s) checked, 6 subscription(s) created
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
seed sub: 10 subscriber profile(s) checked, 0 subscription(s) created
ACTIVE|6
8
SCHEDULED|88
ADVANCE|6
```

</details>

**🤖 Claude:**

The seed works and is idempotent: 6 active subscriptions, 8 members, 88 meals. Now the customer screens.

🔧 **Bash** — Inspect web app structure

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && find . -type f | sort; cat customer/*.jsx 2>/dev/null | head -60; cat cook/routes.jsx; cat shared/api.js | head -60
```

<details><summary>Result</summary>

```
./App.jsx
./cook/CapacityPage.jsx
./cook/MapPin.jsx
./cook/MenuPage.jsx
./cook/PricePage.jsx
./cook/ProfilePage.jsx
./cook/SetupChecklist.jsx
./cook/routes.jsx
./cook/useCookProfile.js
./cook/week.js
./customer/routes.jsx
./main.jsx
./ops/cooks/CooksList.jsx
./ops/routes.jsx
./ops/users/AddUser.jsx
./ops/users/UserDetail.jsx
./ops/users/UsersList.jsx
./rider/pwa.js
./rider/routes.jsx
./shared/AreaLayout.jsx
./shared/LoginPage.jsx
./shared/NotificationBell.jsx
./shared/RequireArea.jsx
./shared/api.js
./shared/auth.jsx
… (cut; 152 lines in full)
```

</details>

🔧 **Bash** — Read existing page patterns and CSS classes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat cook/CapacityPage.jsx; cat cook/MapPin.jsx | head -50; cat shared/format.js; grep -n "^\.\|^[a-z]" styles.css | head -80
```

<details><summary>Result</summary>

```
// COOK-S04 Capacity (COOK-T-15; COOK-WF-03, Q-15 default): meals per day from an effective date.
// A value below meals already committed is refused and the screen says where
// ("You already have 12 meals on Wed 23 Dec", COOK-AC-03).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../shared/api.js';
import { formatDate, formatDateTime } from '../shared/format.js';

export function CapacityPage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ mealsPerDay: '', effectiveFrom: '' });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api.get('/cook/capacity'));
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function save(e) {
    e.preventDefault();
… (cut; 238 lines in full)
```

</details>

🔧 **Bash** — Write customer address and diet screens

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && python3 - <<'EOF'
p='cook/MapPin.jsx'
s=open(p).read()
s=s.replace("export function MapPin({ value, onChange }) {","export function MapPin({ value, onChange, hint = 'Click the map where your kitchen is.' }) {")
s=s.replace(": 'Click the map where your kitchen is.'}",": hint}")
open(p,'w').write(s)
EOF
mkdir -p customer/sub && cd customer/sub && cat > errors.js <<'EOF'
// Turn an ApiError into one line for the customer (SUB screens).
import { formatDate } from '../../shared/format.js';

export function explain(err) {
  if (!err) return null;
  if (err.code === 'CAPACITY_FULL') return `The cook is full on ${(err.details.dates ?? []).map(formatDate).join(', ')}.`;
  if (err.code === 'DIET_MISMATCH') return 'This cook does not list every dietary need on this subscription. Tick "I understand" to go ahead.';
  if (err.code === 'DUPLICATE') return 'Someone on this subscription already has lunch booked for these dates.';
  if (err.code === 'NOT_WORKING_DAY') return 'There are no working days left in that month. Pick a later start date.';
  return err.details?.problems?.map((p) => `${p.field}: ${p.issue}`).join('; ') || err.message;
}
EOF
cat > AddressesPage.jsx <<'EOF'
// SUB-S07 Addresses (SUB-T-17, FR-42): saved delivery addresses with a map pin, a drop note for
// the rider and "Reception only". An address used by a subscription cannot be deleted.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { MapPin } from '../../cook/MapPin.jsx';
import { explain } from './errors.js';

const EMPTY = { label: '', address: '', dropNote: '', receptionOnly: false, point: null };

… (cut; 189 lines in full)
```

<details><summary>Result</summary>

```
62:  delete: (path, opts) => request('DELETE', path, opts),
```

</details>

🔧 **Bash** — Write Find cooks and Cook page screens

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/customer/sub" && sed -i '' 's/api\.del(/api.delete(/' AddressesPage.jsx && cat > FindCooks.jsx <<'EOF'
// SUB-S01 Find cooks (SUB-T-17, SUB-WF-01): pick a delivery address, see cooks nearby with
// distance, price per lunch, rating or "New", a diet match badge or warning, and "Full".
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatKm, formatRupees } from '../../shared/format.js';

export function FindCooks() {
  const [addresses, setAddresses] = useState(null);
  const [addressId, setAddressId] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/me/addresses').then((r) => {
      setAddresses(r.items);
      if (r.items[0]) setAddressId(String(r.items[0].id));
    }, (e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!addressId) return;
    setResult(null);
    api.get('/cooks/search', { query: { addressId } }).then(setResult, (e) => setError(e.message));
  }, [addressId]);

  if (!addresses) return <p className="muted">{error ?? 'Loading…'}</p>;
  if (!addresses.length) {
    return (
… (cut; 148 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write subscribe, payment, subscriptions and group screens

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src/customer/sub" && cat > SubscribePage.jsx <<'EOF'
// SUB-S03 Subscribe (SUB-T-17, SUB-WF-04, D-08, D-09, Q-41 default): start date, who eats, delivery
// address, the server's quote (days × people × price = total, credit used, to pay) and the diet tick.
// Lunch only (SUB-AC-08). The amount always comes from the server (SUB-SEC-04).
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatRupees } from '../../shared/format.js';
import { explain } from './errors.js';

export function SubscribePage() {
  const { cookId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [friends, setFriends] = useState([]);
  const [form, setForm] = useState({ addressId: params.get('addressId') ?? '', startDate: '', memberIds: [], ack: false });
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/me/addresses').then((r) => {
      setAddresses(r.items);
      setForm((f) => ({ ...f, addressId: f.addressId || String(r.items[0]?.id ?? '') }));
    });
    api.get('/groups/invites').then((r) => setFriends(r.items.filter((i) => i.status === 'ACCEPTED')));
  }, []);

  const members = form.memberIds.length + 1;
… (cut; 339 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write customer routes and ops subscriptions

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat > customer/routes.jsx <<'EOF'
// /customer route area. Each module adds its screens here in its build slot.
// MOD-03 SUB: S01 find cooks (home), S02 cook page, S03 subscribe, S04 payment, S05 my
// subscriptions, S06 diet, S07 addresses, S08 group (+ join link).
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { FindCooks } from './sub/FindCooks.jsx';
import { CookPage } from './sub/CookPage.jsx';
import { SubscribePage } from './sub/SubscribePage.jsx';
import { PaymentPage } from './sub/PaymentPage.jsx';
import { SubscriptionsList, SubscriptionDetail } from './sub/SubscriptionsPage.jsx';
import { DietPage } from './sub/DietPage.jsx';
import { AddressesPage } from './sub/AddressesPage.jsx';
import { GroupPage, JoinPage } from './sub/GroupPage.jsx';

const NAV = [
  { to: '/customer', label: 'Find cooks' },
  { to: '/customer/subscriptions', label: 'My lunches' },
  { to: '/customer/group', label: 'Group' },
  { to: '/customer/diet', label: 'Diet' },
  { to: '/customer/addresses', label: 'Addresses' },
];

export const customerRoutes = (
  <Route
    path="/customer"
    element={
      <RequireArea area="customer">
        <AreaLayout title="Dabba" nav={NAV} />
… (cut; 121 lines in full)
```

<details><summary>Result</summary>

```
// /ops route area. Each module adds its screens here in its build slot.
// FINANCE uses this app too, finance screens only (Q-30 default); the server's guard() is the control.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { UsersList } from './users/UsersList.jsx';
import { AddUser } from './users/AddUser.jsx';
import { UserDetail } from './users/UserDetail.jsx';
import { CooksList } from './cooks/CooksList.jsx';

function Home() {
  return (
    <section>
      <h1>Ops</h1>
      <p className="muted">Screens for this app are added module by module.</p>
    </section>
  );
}

const NAV = [
  { to: '/ops/users', label: 'Users' }, // IAM-S04 (OPS and FINANCE)
  { to: '/ops/cooks', label: 'Cooks' }, // COOK-S07 (OPS and FINANCE)
];

export const opsRoutes = (
… (cut; 41 lines in full)
```

</details>

**🤖 Claude:**

The customer screens are written. Now I'm wiring the ops subscriptions screen, building the web app, and ticking slot 3's tasks.

🔧 **Bash** — Register ops screen and build web

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && python3 - <<'EOF'
p='ops/routes.jsx'
s=open(p).read()
s=s.replace("import { CooksList } from './cooks/CooksList.jsx';","import { CooksList } from './cooks/CooksList.jsx';\nimport { SubscriptionsList } from './subscriptions/SubscriptionsList.jsx';")
s=s.replace("  { to: '/ops/cooks', label: 'Cooks' }, // COOK-S07 (OPS and FINANCE)","  { to: '/ops/cooks', label: 'Cooks' }, // COOK-S07 (OPS and FINANCE)\n  { to: '/ops/subscriptions', label: 'Subscriptions' }, // SUB-S09 (OPS and FINANCE)")
s=s.replace('    <Route path="cooks" element={<CooksList />} />','    <Route path="cooks" element={<CooksList />} />\n    <Route path="subscriptions" element={<SubscriptionsList />} />')
open(p,'w').write(s)
EOF
cd .. && npm run build 2>&1 | tail -4
```

<details><summary>Result</summary>

```
precache  7 entries (491.57 KiB)
files generated
  dist/sw.js
  dist/workbox-2fbc6a65.js
```

</details>

🔧 **Bash** — Run all tests and read TASKS.md

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && (cd server && npm test 2>&1 | grep -E "ℹ (tests|pass|fail|skipped|todo)"); grep -n "\- \[" modules/MOD-03-discovery-subscription/tasks.md | head -3; sed -n 1,83p modules/TASKS.md
```

<details><summary>Result</summary>

```
ℹ tests 122
ℹ pass 118
ℹ fail 0
ℹ skipped 3
ℹ todo 1
20:- [ ] **SUB-T-01** Migration `003_sub.sql`: `saved_address`, `dietary_need`, `dietary_note`, `subscription`, `subscription_member`, `subscription_purchase`, `group_invite` — needs COOK-T-01
21:- [ ] **SUB-T-02** Settings `sub.searchRadiusKm = 5`, `sub.paymentHoldMinutes = 15`, `sub.renewOfferFromDay = 25` — needs CORE-T-04
22:- [ ] **SUB-T-03** Saved addresses CRUD with map pin, drop note, `reception_only`; delete refused while used by an active subscription — needs SUB-T-01
# Dabba — Task Tracker (all modules)

| Field | Value |
|---|---|
| Parent | [`PLAN.md`](PLAN.md) (build slots, migration order, stubs, test approach) |
| Baseline | `requirement.md` v0.3 |
| Status | Slots 0–2 done (IAM-T-19 waits for slot 8); slot 3 next |

Each module keeps its own checklist in `tasks.md` next to its `plan.md`. This file holds the core foundation checklist and the progress table. Update the **Done** column when a module's checklist changes.

## 1. Progress

| Slot | Module | Task list | Tasks | Tests | Done |
|---|---|---|---|---|---|
| 0 | Core | [Section 2](#2-core-foundation-core-t) | 15 | — | 15 / 15 |
| 1 | MOD-01 IAM | [tasks](MOD-01-identity-accounts/tasks.md) | 20 | 5 | 19 / 20 |
| 2 | MOD-02 COOK | [tasks](MOD-02-cook-profile-menu/tasks.md) | 17 | 8 | 17 / 17 |
… (cut; 91 lines in full)
```

</details>

🔧 **Bash** — Tick slot 3 tasks

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && tick() { f=$1; shift; for id in "$@"; do sed -i '' "s/^- \[ \] \*\*$id\*\*/- [x] **$id**/" $f; done; }; tick MOD-03-discovery-subscription/tasks.md SUB-T-0{1..9} SUB-T-1{0..9}; tick MOD-06-daily-orders-capacity/tasks.md ORD-T-0{1..6}; tick MOD-13-payments-payouts-reconciliation/tasks.md FIN-T-0{1..4}; tick MOD-04-trial-referral/tasks.md PRM-T-01; for f in MOD-03*/tasks.md MOD-06*/tasks.md MOD-13*/tasks.md MOD-04*/tasks.md; do echo "$f $(grep -c '^- \[x\]' $f)/$(grep -c '^- \[' $f)"; done
```

<details><summary>Result</summary>

```
MOD-03-discovery-subscription/tasks.md 19/33
MOD-06-daily-orders-capacity/tasks.md 6/30
MOD-13-payments-payouts-reconciliation/tasks.md 4/30
MOD-04-trial-referral/tasks.md 1/21
```

</details>

🔧 **Bash** — Update progress table and build notes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slots 0–2 done (IAM-T-19 waits for slot 8); slot 3 next |","| Status | Slots 0–3 done (IAM-T-19 waits for slot 8); slot 4 next |")
s=s.replace("| 19 | 11 | 0 / 19 |","| 19 | 11 | 19 / 19 |")
s=s.replace("| 18 | 9 | 0 / 18 |","| 18 | 9 | 6 / 18 |")
s=s.replace("| 17 | 10 | 0 / 17 |","| 17 | 10 | 4 / 17 |")
s=s.replace("| 11 | 8 | 0 / 11 |","| 11 | 8 | 1 / 11 |")
s=s.replace("| **51 / 215** |","| **81 / 215** |")
s=s.replace("- [ ] `ord.maxCommittedFrom()` returns 0. Used by COOK capacity reduction; removed by ORD-T-05 (slot 3).","- [x] `ord.maxCommittedFrom()` returns 0. Used by COOK capacity reduction; removed by ORD-T-05 (slot 3).")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 3, SUB + ORD-T-01–06 + FIN-T-01–04 + PRM-T-01):**

- Migrations `003_sub.sql`, `004_prm.sql`, `005_ord.sql`, `013_fin.sql`. `meal.code` is `UNIQUE (date, code)`, not `UNIQUE`: the code uses a daily sequence (ORD design 4 vs 5.2, doc conflict). `meal_event.meal_id` has no foreign key, so released `HELD` rows keep their history. `saved_address.deleted_at` added: deleting hides an address that meals still refer to.
- ORD: `modules/ord/status.js` (`transition`, the only writer of `meal.status`), `capacity.js` (`tryAssign` and wrappers, `committed`, `spare`, `maxCommittedFrom`), `meals.js` (box code, diet snapshot). COOK now reads the real `maxCommittedFrom`; `ord/stub.js` is gone. `ord.rankScore` is a stub in `ord/service.js` until ORD-T-12. BKP installs its unavailability check through `ord.setUnavailabilityCheck` (slot 7).
- FIN: `modules/fin/ledger.js` (`post` refuses unbalanced lines, idempotency keys, `creditBalance`, `postAdvance`), `core/payments/` (adapter + `MockGateway`, HMAC-SHA256 signature in `x-mock-signature`, secret `DABBA_MOCK_GATEWAY_SECRET`), `modules/fin/payments.js` (create payment, webhook, late success → re-hold or full refund; the late-success part is FIN-T-05, ticked in slot 6 with its test). `app.js` keeps the raw request body for signature checks. Mock checkout page: `GET /api/v1/payments/mock/checkout/:orderId`.
- SUB: diet mismatch answers 422 `DIET_MISMATCH` (design) where SUB-TC-19 says 400 (doc conflict). Invites are bound to the invited phone number; an unknown, used, expired or someone else's token all give 404. An overlap with any member's pending or active subscription gives 409 `DUPLICATE`.
- Harness: `address`, `meal` (fixture rows) and `subscription` (real purchase path, activated) factories.
- Web: customer screens SUB-S01–S08 in `web/src/customer/sub/`, ops SUB-S09 in `web/src/ops/subscriptions/`.

## 3. Stubs to Remove""")
open(p,'w').write(s)
EOF
grep -n "Status\|81 / 215" TASKS.md | head
```

<details><summary>Result</summary>

```
7:| Status | Slots 0–3 done (IAM-T-19 waits for slot 8); slot 4 next |
29:| | **Total** | | **215** | **110** | **81 / 215** |
```

</details>

**🤖 Claude:**

Slot 3 is done: 118 tests pass, 3 skipped, 1 todo for slot 5. Moving on to slot 4 (MOD-05 CHG).

🔧 **Bash** — Read CHG design

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-05-subscription-changes" && sed -n 10,179p design.md
```

🔧 **Bash** — Read CHG plan and test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-05-subscription-changes" && sed -n 14,87p plan.md; sed -n 20,87p test-cases.md
```

<details><summary>Result</summary>

````
## 1. Summary

Skip a day, pause a range, resume early, send one day's lunch to another address, and cancel late (charged). Every request is checked against the meal's cut-off on **server time** and recorded as an immutable `meal_change`, accepted or refused. This module also owns the **billable rule** per meal status, which MOD-13 uses.

## 2. Spec Deltas (v0.3)

| Spec item | v0.3 decision | Design |
|---|---|---|
| Section 4, CHG-RL-01 (Q-11a, P1) | D-10: 15 minutes **before the cook starts cooking**; D-02: same 15 minutes for skip, pause and address change | `cutoffAt = date + cook.cooking_start_time − 15 min`, one cut-off for all change types. 15 is `cutoff.minutesBeforeCooking`; the start time is per cook (Q-11b default). CHG-AC-06 is met by both being data, not code |
| CHG-WF-05 step 4 (Q-12a) | D-11: late-cancelled meal **not delivered**; **cook paid in full** | `CANCELLED_LATE` is removed from the rider's run; it counts as committed for the cook and is billable; cook earns their full price |
| Section 6 "Late or wrong but delivered" (Q-24) | D-20: full refund of that meal | Billable, then compensated in full by MOD-10/13 |
| Spec "the cut-off instant" (part of Q-11a) | Not stated | A request received **at or after** `cutoffAt` is late |

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-04 | A member can change their own meals; the owner can change any member's meals |
| Q-09 | Pause 1 to 20 working days (`chg.pauseMaxWorkingDays`); paused meals are credited (Q-13), end date unchanged |
| Q-10 | Any address within `sub.searchRadiusKm` of that meal's cook; no charge |
| Q-43 | Undo allowed before the cut-off; undoing a skip or pause needs capacity again |

## 4. Data Model

```sql
… (cut; 169 lines in full)
````

</details>

<details><summary>Result</summary>

```
Skip a day, pause a range, resume, change the address for one day, undo, and cancel late with a charge. Every change checks the meal's server-side cut-off (cook start − 15 min, D-10), goes through ORD for the status write, and is logged in the insert-only `meal_change` table, accepted or refused. Also owns `chg.billable(meal)`, the one rule FIN uses to decide what is charged.

Follows v0.3: one cut-off for all change types (D-02, D-10); a request **at** the cut-off is late; late-cancelled meals are not delivered and the cook is paid in full (D-11); late or wrong delivered meals are billable then refunded (D-20).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-03 SUB | Subscriptions, members, saved addresses |
| ORD-T-01 to ORD-T-05 | `meal.cutoff_at`, `ord.transition`, `ord.tryAssign`, `ord.reschedule`, `ord.setDayAddress` |
| CORE-T-03 | `clock.now()` only; never the phone's time |

## 3. Build Order

1. Schema → 2. Common change pipeline → 3. Skip / undo → 4. Address / undo → 5. Late cancel → 6. Pause / resume → 7. `billable` → 8. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| CHG-T-01 | Migration `006_chg.sql`: `pause`, `meal_change` with no-update and no-delete triggers | `server/migrations/006_chg.sql` | design 4, CHG-RL-06, CHG-SEC-04 | ORD-T-01 |
| CHG-T-02 | Setting `chg.pauseMaxWorkingDays = 20` | `server/seed/settings.js` | Q-09 default | CORE-T-04 |
| CHG-T-03 | `isBeforeCutoff(meal) = clock.now() < meal.cutoff_at`; `canChange` and `cutoffAt` added to every meal sent to the Customer app | `modules/chg/cutoff.js` | CHG-RL-01, -02, CHG-EC-01 | ORD-T-01 |
| CHG-T-04 | Common pipeline: ownership (own meal or subscription owner) → `BEGIN IMMEDIATE` → re-read → status and cut-off check → on refusal still write `meal_change` with `accepted = 0` and code → on success `ord.transition` + `meal_change` → commit → publish | `modules/chg/service.js` | design 5.2, CHG-SEC-01, Q-04 default | CHG-T-01, CHG-T-03 |
| CHG-T-05 | `POST /meals/:id/skip`: `SCHEDULED` → `SKIPPED` before cut-off; after → 409 `AFTER_CUTOFF` with `lateCancelAllowed` and the charge | `routes.js`, `service.js` | CHG-WF-01, CHG-RL-03 | CHG-T-04 |
… (cut; 142 lines in full)
```

</details>

🔧 **Bash** — Check settings change event

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 100,135p src/core/settings.js; ls migrations
```

<details><summary>Result</summary>

```
}

/** Validate and store a new value. Returns { key, oldValue, value }. */
export function set(key, value, byUserId = null) {
  const def = definitionOf(key);
  const problem = check(def, value);
  if (problem) throw new AppError('VALIDATION', 400, { key, problems: [{ field: 'value', issue: problem }] });
  const result = tx.immediate((conn) => {
    const at = nowIso();
    const row = conn.prepare('SELECT value_json FROM setting WHERE key = ?').get(key);
    const oldJson = row ? row.value_json : JSON.stringify(def.default);
    const newJson = JSON.stringify(value);
    conn
      .prepare(
        `INSERT INTO setting (key, value_json, updated_at, updated_by) VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json,
           updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      )
      .run(key, newJson, at, byUserId);
    conn
      .prepare(
        'INSERT INTO setting_history (key, old_json, new_json, changed_at, changed_by) VALUES (?, ?, ?, ?, ?)',
      )
      .run(key, row ? row.value_json : null, newJson, at, byUserId);
    publish('setting.changed', { key, oldValue: JSON.parse(oldJson), value, by: byUserId }, conn);
… (cut; 43 lines in full)
```

</details>

**🤖 Claude:**

Slot 4 (CHG). CHG-AC-06 needs meal cut-offs recomputed when a cook's start time or the cut-off setting changes, which is ORD-T-08. I'm pulling that task forward into this slot.

🔧 **Bash** — CHG migration, setting, ORD-T-08 recompute

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat > migrations/006_chg.sql <<'EOF'
-- 006_chg.sql: MOD-05 CHG, subscription changes (CHG design Section 4).
-- Every change request, accepted or refused, is one insert-only meal_change row (CHG-RL-06, CHG-SEC-04).
-- meal_change.meal_id has no foreign key, like meal_event: a refused change may name a HELD meal
-- that is later deleted when its purchase is released.

CREATE TABLE pause (
  id              INTEGER PRIMARY KEY,
  subscription_id INTEGER NOT NULL REFERENCES subscription(id),
  user_id         INTEGER NOT NULL REFERENCES user(id),
  from_date       TEXT NOT NULL,
  to_date         TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('ACTIVE','ENDED_EARLY','CANCELLED')),
  created_at      TEXT NOT NULL,
  created_by      INTEGER NOT NULL REFERENCES user(id)
);
CREATE INDEX pause_sub ON pause(subscription_id, user_id);

CREATE TABLE meal_change (
  id             INTEGER PRIMARY KEY,
  meal_id        INTEGER NOT NULL,
  type           TEXT NOT NULL CHECK (type IN ('SKIP','UNDO_SKIP','PAUSE','RESUME','ADDRESS_CHANGE','UNDO_ADDRESS','LATE_CANCEL')),
  pause_id       INTEGER REFERENCES pause(id),
  requested_by   INTEGER NOT NULL REFERENCES user(id),
  requested_at   TEXT NOT NULL,
  cutoff_at      TEXT NOT NULL,
  accepted       INTEGER NOT NULL CHECK (accepted IN (0,1)),
  refusal_code   TEXT,
  from_status    TEXT,
  to_status      TEXT,
… (cut; 98 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write CHG cutoff, billable, repo

```bash
mkdir -p "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/chg" && cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/chg" && cat > cutoff.js <<'EOF'
// MOD-05 CHG cut-off check (CHG-T-03, CHG design 5.1; CHG-RL-01, -02, CHG-EC-01, D-02, D-10).
// The cut-off is stored on each meal by ORD; the server clock decides, never the phone.
// A request at the cut-off instant is late.

import { now } from '../../core/clock.js';

export function isBeforeCutoff(meal, at = now()) {
  return at.getTime() < Date.parse(meal.cutoff_at);
}

/** Statuses a subscriber can still change before the cut-off. */
const CHANGEABLE = ['SCHEDULED', 'SKIPPED', 'PAUSED'];

/** { cutoffAt, canChange } added to every meal sent to the Customer app. */
export function changeInfo(meal) {
  return { cutoffAt: meal.cutoff_at, canChange: CHANGEABLE.includes(meal.status) && isBeforeCutoff(meal) };
}
EOF
cat > billable.js <<'EOF'
// MOD-05 CHG billable rule (CHG-T-11, CHG design 5.6; CHG-RL-05, FR-15, D-03, D-11, D-14, D-20).
// The single rule MOD-13 uses to decide whether the customer pays for a meal.
//   DELIVERED (on time, late or wrong)  → billable (late/wrong is then refunded in full by MOD-10, D-20)
//   CANCELLED_LATE                       → billable; the cook is paid in full (D-03, D-11)
//   SKIPPED, PAUSED, FAILED, UNFULFILLED, CANCELLED_BY_OPS → not billable
//   Trial meals                          → never billable to the customer (Dabba pays the cook, MOD-04)
// Statuses that are not final yet → null.

const BILLABLE = new Set(['DELIVERED', 'CANCELLED_LATE']);
const NOT_BILLABLE = new Set(['SKIPPED', 'PAUSED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS']);
… (cut; 124 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write CHG service

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && cat >> sub/service.js <<'EOF'

// ---------------------------------------------------------------------------
// Service object for other modules (CHG, PRM, DLV, OPS).

export const sub = {
  subscriptionById: (id, conn) => repo.subscriptionById(id, conn),
  memberOf: (subscriptionId, userId, conn) => repo.memberOf(subscriptionId, userId, conn),
  membersOf: (subscriptionId, conn) => repo.membersOf(subscriptionId, conn),
  addressById: (id, conn) => repo.addressById(id, conn),
  dietOf: (userId, conn) => repo.dietOf(userId, conn),
};
EOF
cat > chg/service.js <<'EOF'
// MOD-05 CHG service: skip, undo skip, one-day address, late cancel (CHG design 5.2 – 5.5; spec
// CHG-WF-01, -04, -05, -06). Every request runs the common pipeline (design 5.2): ownership →
// BEGIN IMMEDIATE → re-read → status and cut-off check → status write through ORD → a meal_change
// row, accepted or refused. Server time only (CHG-RL-02, CHG-SEC-02).

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { distanceKm } from '../../core/geo.js';
import { ord } from '../ord/service.js';
import { cook } from '../cook/service.js';
import { sub } from '../sub/service.js';
import { isBeforeCutoff, changeInfo } from './cutoff.js';
import * as repo from './repo.js';

… (cut; 198 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write CHG pause, routes, index; wire into SUB detail

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/chg" && cat > pause.js <<'EOF'
// MOD-05 CHG pause and resume (CHG-T-09, CHG-T-10; CHG design 5.4; CHG-WF-02, -03, CHG-EC-02, -03,
// Q-09 default). A pause covers 1 to chg.pauseMaxWorkingDays working days of one person's meals; each
// meal is paused only if it is SCHEDULED and before its cut-off, otherwise it is listed in notPaused.
// Resuming puts paused meals back only where the cook still has room.

import { tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { AppError, fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import * as calendar from '../../core/calendar.js';
import { ord } from '../ord/service.js';
import { sub } from '../sub/service.js';
import { isBeforeCutoff } from './cutoff.js';
import * as repo from './repo.js';

const bad = (field, issue) => new AppError('VALIDATION', 400, { problems: [{ field, issue }] });

function record(c, meal, userId, pauseId, type, { accepted, refusalCode, toStatus }) {
  repo.insertChange(
    { mealId: meal.id, type, pauseId, requestedBy: userId, requestedAt: nowIso(), cutoffAt: meal.cutoff_at, accepted, refusalCode, fromStatus: meal.status, toStatus },
    c,
  );
}

/** Owner may pause any member's meals; a member only their own (Q-04 default). */
function checkAccess(userId, subscription, targetUserId) {
  if (!subscription || (subscription.owner_id !== userId && !sub.memberOf(subscription.id, userId))) throw fail('NOT_FOUND', 'Subscription not found');
  if (targetUserId !== userId && subscription.owner_id !== userId) throw fail('FORBIDDEN', 'You can only pause your own lunches');
  if (!sub.memberOf(subscription.id, targetUserId)) throw bad('userId', 'not on this subscription');
… (cut; 184 lines in full)
```

<details><summary>Result</summary>

```
19:import { changeInfo } from '../chg/cutoff.js';
392:    .map((m) => ({ id: m.id, date: m.date, subscriberId: m.subscriber_id, status: m.status, mealPricePaise: m.meal_price_paise, deliveryAddressId: m.delivery_address_id, ...changeInfo(m) }));
```

</details>

🔧 **Write** `server/src/modules/chg/chg.test.js` (304 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/chg/chg.test.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Run CHG tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && node --test src/modules/chg/chg.test.js 2>&1 | grep -E "✖|ℹ (pass|fail|todo)|AssertionError|Error:|expected|actual|at .*chg\.test" | head -40
```

<details><summary>Result</summary>

```
✖ CHG-TC-08 Cook start time change moves the cut-off (1.246678ms)
✖ CHG-TC-09 Setting change moves the cut-off (5.615962ms)
✖ CHG-TC-12 Server time decides, not the phone (5.159735ms)
✖ CHG-TC-23 Member skips own meal; owner skips any (14.414674ms)
ℹ pass 21
ℹ fail 4
ℹ todo 2
✖ failing tests:
test at src/modules/chg/chg.test.js:113:1
✖ CHG-TC-08 Cook start time change moves the cut-off (1.246678ms)
      at subscriber (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/chg/chg.test.js:28:23) {
test at src/modules/chg/chg.test.js:128:1
✖ CHG-TC-09 Setting change moves the cut-off (5.615962ms)
      at subscriber (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/chg/chg.test.js:28:23) {
test at src/modules/chg/chg.test.js:162:1
✖ CHG-TC-12 Server time decides, not the phone (5.159735ms)
      at subscriber (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/chg/chg.test.js:28:23) {
test at src/modules/chg/chg.test.js:268:1
✖ CHG-TC-23 Member skips own meal; owner skips any (14.414674ms)
      at subscriber (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/chg/chg.test.js:28:23) {
```

</details>

🔧 **Bash** — Inspect TC-08 failure

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && node --test --test-name-pattern="TC-08" src/modules/chg/chg.test.js 2>&1 | grep -B2 -A12 "TC-08" | head -40
```

<details><summary>Result</summary>

```
✔ CHG-TC-08 Cook start time change moves the cut-off (35.721972ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 632.382436
```

</details>

**🤖 Claude:**

CHG is mostly passing. Four tests fail only when run in sequence; checking why.

🔧 **Bash** — Show TC-08 error message

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && node --test src/modules/chg/chg.test.js 2>&1 | grep -A8 "✖ CHG-TC-08" | tail -9
```

<details><summary>Result</summary>

```
✖ CHG-TC-08 Cook start time change moves the cut-off (1.506949ms)
  Error [AppError]: This cook has not set a price
      at fail (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/errors.js:46:10)
      at quote (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/quote.js:35:17)
      at createWithHold (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/service.js:189:13)
      at file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/service.js:259:5
      at runImmediate (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/db.js:67:24)
      at Object.immediate (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/db.js:90:12)
      at Module.subscribe (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/service.js:258:50)
```

</details>

🔧 **Bash** — Fix TC-08 and show remaining errors

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/chg/chg.test.js'
s=open(p).read()
s=s.replace("""  const cookB = factories.build('cook', { ...K, mealsPerDay: 10 });
  at('2027-01-10', '12:00');""","""  at('2027-01-10', '12:00');
  const cookB = factories.build('cook', { ...K, mealsPerDay: 10 });""")
open(p,'w').write(s)
EOF
node --test src/modules/chg/chg.test.js 2>&1 | grep -A3 "^✖ CHG" | grep -v "^--" | head -20
```

<details><summary>Result</summary>

```
✖ CHG-TC-09 Setting change moves the cut-off (7.184088ms)
✔ CHG-TC-10 Not-delivered meals not billed (0.280774ms)
✔ CHG-TC-11 Late-cancelled meal not delivered, cook paid (0.357608ms)
✖ CHG-TC-12 Server time decides, not the phone (6.056264ms)
✔ CHG-TC-13 Refused change is recorded (5.03963ms)
✔ CHG-TC-14 Change records cannot be edited (0.624642ms)
✔ CHG-TC-15 Undo skip before cut-off (5.70284ms)
✖ CHG-TC-23 Member skips own meal; owner skips any (15.203141ms)
✔ CHG-TC-24 Weekend dates ignored in pause (3.838407ms)
✔ CHG-TC-25 Others cannot change a meal (3.521277ms)
✔ CHG-TC-26 One-day address visible only to that day's rider (0.137755ms) # rider runs are MOD-08 DLV (slot 8)
✖ CHG-TC-09 Setting change moves the cut-off (7.184088ms)
  Error [AppError]: The cook is full on 2027-01-18, 2027-01-19, 2027-01-20, 2027-01-21, 2027-01-22, 2027-01-25, 2027-01-26, 2027-01-27, 2027-01-28, 2027-01-29
      at fail (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/errors.js:46:10)
      at holdMeals (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/purchase.js:60:11)
✖ CHG-TC-12 Server time decides, not the phone (6.056264ms)
  Error [AppError]: The cook is full on 2027-01-18, 2027-01-19, 2027-01-20, 2027-01-21, 2027-01-22, 2027-01-25, 2027-01-26, 2027-01-27, 2027-01-28, 2027-01-29
      at fail (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/errors.js:46:10)
      at holdMeals (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/sub/purchase.js:60:11)
✖ CHG-TC-23 Member skips own meal; owner skips any (15.203141ms)
```

</details>

**🤖 Claude:**

The cause is test data: cook1 has a 10-meal capacity and the tests fill it. Raising it to 30.

🔧 **Bash** — Raise cook1 capacity and rerun

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -i '' "s/const cook1 = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 10 });/const cook1 = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 30 });/; s/^\/\/ cook1 starts at 09:00 (cut-off 08:45), ₹100 (meal 11000 paise), capacity 10./\/\/ cook1 starts at 09:00 (cut-off 08:45), ₹100 (meal 11000 paise), capacity 30 (test-cases.md says 10; the file needs more subscribers)./" src/modules/chg/chg.test.js && node --test src/modules/chg/chg.test.js 2>&1 | grep -E "ℹ (pass|fail|todo)"; node --test src/modules/chg/chg.test.js 2>&1 | grep -A6 "^✖ CHG" | head -20
```

<details><summary>Result</summary>

```
ℹ pass 24
ℹ fail 1
ℹ todo 2
✖ CHG-TC-09 Setting change moves the cut-off (38.324291ms)
✔ CHG-TC-10 Not-delivered meals not billed (0.812728ms)
✔ CHG-TC-11 Late-cancelled meal not delivered, cook paid (0.327373ms)
✔ CHG-TC-12 Server time decides, not the phone (29.079194ms)
✔ CHG-TC-13 Refused change is recorded (2.384239ms)
✔ CHG-TC-14 Change records cannot be edited (0.576416ms)
✔ CHG-TC-15 Undo skip before cut-off (4.658575ms)
--
✖ CHG-TC-09 Setting change moves the cut-off (38.324291ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  
  200 !== 409
  
      at TestContext.<anonymous> (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/chg/chg.test.js:136:12)
      at process.processTicksAndRejections (node:internal/process/task_queues:104:5)
[This command modified 1 file you've previously read: src/modules/chg/chg.test.js. Call Read before editing.]
```

</details>

**🤖 Claude:**

TC-09 shows a core bug: `settings.set` clears its cache only after the after-commit handlers have run, so a `setting.changed` listener still reads the old value. Fixing it in `core/settings.js`.

🔧 **Bash** — Fix settings cache timing and run all tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/core/settings.js'
s=open(p).read()
s=s.replace("""    publish('setting.changed', { key, oldValue: JSON.parse(oldJson), value, by: byUserId }, conn);
    return { key, oldValue: JSON.parse(oldJson), value };
  });
  cache = null; // reload on next read
  return result;""","""    publish('setting.changed', { key, oldValue: JSON.parse(oldJson), value, by: byUserId }, conn);
    // Drop the cache before commit, so setting.changed listeners (run after commit) read the new value.
    cache = null;
    return { key, oldValue: JSON.parse(oldJson), value };
  });
  cache = null; // and again, in case a read inside the transaction refilled it
  return result;""")
open(p,'w').write(s)
EOF
npm test 2>&1 | grep -E "ℹ (tests|pass|fail|skipped|todo)|^✖"
```

<details><summary>Result</summary>

```
ℹ tests 149
ℹ pass 143
ℹ fail 0
ℹ skipped 3
ℹ todo 3
```

</details>

**🤖 Claude:**

All 143 pass. Now the CHG screens: the day sheet, late-cancel warning and pause inside My subscription, plus the ops change log.

🔧 **Bash** — Write CHG screens and build web

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && mkdir -p customer/meals ops/meals && cat > customer/meals/DaySheet.jsx <<'EOF'
// CHG-S01 – S03 (CHG-T-13; CHG-WF-01, -04, -05, -06): one lunch's actions inside SUB-S05.
// Before the cut-off: Skip / Undo, Change address / Undo, with a "Change by 08:45" countdown.
// After it: only "Cancel (you will be charged)", with the warning (CHG-S03). The server re-checks
// every request on its own clock (CHG-RL-02).
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatRupees, formatTime } from '../../shared/format.js';

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

function left(ms) {
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h >= 24 ? null : h ? `${h} h ${m} min left` : `${m} min left`;
}

export function DaySheet({ meal, addresses, defaultAddressId, onChanged }) {
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [warn, setWarn] = useState(null);
… (cut; 229 lines in full)
```

<details><summary>Result</summary>

```
✓ built in 2.55s
```

</details>

🔧 **Bash** — Check useAuth and tick CHG tasks

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && sed -n 50,70p web/src/shared/auth.jsx; cd modules && tick() { f=$1; shift; for id in "$@"; do sed -i '' "s/^- \[ \] \*\*$id\*\*/- [x] **$id**/" $f; done; }; tick MOD-05-subscription-changes/tasks.md CHG-T-0{1..9} CHG-T-1{0..5}; tick MOD-06-daily-orders-capacity/tasks.md ORD-T-08; grep -c "^- \[x\]" MOD-05-subscription-changes/tasks.md
```

<details><summary>Result</summary>

```
    clear();
  }, [clear]);

  const value = useMemo(() => ({ token, user, loading, signIn, signOut }), [token, user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
15
```

</details>

🔧 **Bash** — Update tracker; read ORD test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slots 0–3 done (IAM-T-19 waits for slot 8); slot 4 next |","| Status | Slots 0–4 done (IAM-T-19 waits for slot 8); slot 5 next |")
s=s.replace("| 15 | 10 | 0 / 15 |","| 15 | 10 | 15 / 15 |")
s=s.replace("| 18 | 9 | 6 / 18 |","| 18 | 9 | 7 / 18 |")
s=s.replace("| **81 / 215** |","| **97 / 215** |")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 4, CHG + ORD-T-08):**

- ORD-T-08 pulled forward from slot 5: CHG-AC-06 needs `meal.cutoff_at` to follow a start-time or `cutoff.minutesBeforeCooking` change. Meals not yet locked (`HELD`, `SCHEDULED`, `SKIPPED`, `PAUSED`) take the new cut-off from tomorrow; today's never moves.
- Core fix: `settings.set()` now clears its cache before the after-commit handlers run, so a `setting.changed` listener reads the new value.
- `meal_change.meal_id` has no foreign key (like `meal_event`). Late cancel without `confirmCharge` answers 422 `CHARGE_NOT_CONFIRMED` with `chargePaise`, and the request is recorded as refused.
- Pause: days without a meal (before a member's start) are listed in `notPaused` with reason `NO_MEAL`. Resume also returns `late[]` for days whose cut-off passed.
- CHG-TC-11 (rider run, settlement), CHG-TC-19 (credit) and CHG-TC-26/27 are finished in the DLV, FIN and ORD test files.

## 3. Stubs to Remove""")
open(p,'w').write(s)
EOF
sed -n 1,30p MOD-06-daily-orders-capacity/test-cases.md | tail -12; sed -n 30,88p MOD-06-daily-orders-capacity/test-cases.md
```

<details><summary>Result</summary>

```
| Name | Setup |
|---|---|
| `cook3` | Capacity 3 per day, start 09:00 |
| `cookA` | Rating 4.8 from 20 ratings, joined 1 year ago |
| `cookB` | Rating 3.9 from 20 ratings, joined 1 year ago |
| `cookC` | Joined 5 days ago, 0 ratings |
| `sub1`–`sub4` | Subscribers; `sub1` diet PEANUT, `sub2` diet JAIN |
| Clock | Thursday 2026-12-31 12:00 IST unless stated |

## 3. Test Cases

### 3.1 Acceptance criteria
### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| ORD-TC-01 | One meal per working day on activation | ORD-AC-01, ORD-WF-01, D-16 | API | P1 | — | `sub1` subscribes to `cook3` for Jan 2027 from 1 Jan; pay | 21 meals, all Mon–Fri; none on 2, 3, 9, 10… |
| ORD-TC-02 | Meal copies its snapshot | ORD-WF-01 step 2 | API | P1 | After ORD-TC-01 | Read any meal | Has subscriber, cook, address, `diet_snapshot` [PEANUT], price snapshot, `cutoff_at` |
| ORD-TC-03 | Capacity never exceeded across all entry points | ORD-AC-02, ORD-RL-01, ORD-WF-02 step 4 | API | P1 | `cook3` has 3 meals on Mon 2027-01-04 (from `sub1`–`sub3`) | Into Mon: trial (`sub4`), undo-skip of a meal whose slot was taken, resume of a paused meal, backup from another cook | All refused with capacity error; committed for Mon stays 3 |
| ORD-TC-04 | Race for the last slot | ORD-AC-03, ORD-EC-01, ORD-SEC-02 | Conc | P1 | `cook3` has 2 meals on Mon | 10 parallel `tryAssign` on separate connections | Exactly 1 new meal; 9 refused; committed = 3 |
| ORD-TC-05 | Lock at cut-off | ORD-AC-04, ORD-WF-03, D-10 | Unit | P1 | 3 `SCHEDULED` meals on Mon; clock Mon 08:44 | Tick; move to 08:45; tick | After first tick still `SCHEDULED`; after second all `LOCKED` |
| ORD-TC-06 | Cook sees final list with diet notes | ORD-AC-04, ORD-WF-04 | API | P1 | After ORD-TC-05 | `cook3`: `GET /cook/days/2027-01-04` | `final: true`, count 3, dish from menu, diet groups (1 × PEANUT, 1 × JAIN, 1 × none) |
| ORD-TC-07 | Ready records handover time | ORD-AC-05, ORD-WF-05 | API | P1 | Locked meals; clock 12:10 | `POST /cook/days/2027-01-04/ready` | Each meal `READY`, `ready_at` = 12:10 IST; one `meal_event` per meal |
| ORD-TC-08 | Rating raises rank; new cook still listed | ORD-AC-06, ORD-RL-04, ORD-EC-05, Until Q-27 | Unit | P1 | `cookA`, `cookB`, `cookC` with equal spare capacity | Compute ranking | `cookA` above `cookB`; `cookC` present with score ≥ mean of all |

… (cut; 71 lines in full)
```

</details>

**🤖 Claude:**

Slot 4 is done. Slot 5 (ORD rest) next: lock job, integrity check, cook day list and ready, ranking, read APIs and screens.

🔧 **Bash** — Check RAT design for rating source

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n 60,140p MOD-11-ratings/design.md | head -60; grep -n "ratingSummary\|rating.changed\|rankScore" MOD-11-ratings/design.md MOD-11-ratings/plan.md | head
```

<details><summary>Result</summary>

```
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
… (cut; 56 lines in full)
```

</details>

🔧 **Bash** — Write RAT stub, ORD ranking and jobs

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && cat > rat/stub.js <<'EOF'
// TEMPORARY STUB (PLAN.md Section 4): "Rating summary returns New", used by the cook page
// (COOK-T-11), SUB search and ORD ranking. Removed by RAT-T-03 (slot 12), which reads real ratings.
// Tests may stand in rating data with setRatingStats() until then (ORD-AC-06 fixture).

let stats = () => null; // cookId → { count, sum } | null

/** → { label, average, count } for a cook. */
export function ratingSummary(cookId) {
  const s = stats(cookId);
  return s?.count ? { label: null, average: Math.round((s.sum / s.count) * 10) / 10, count: s.count } : { label: 'New', average: null, count: 0 };
}

/** Count and sum of visible scores for one cook → { count, sum }. */
export function ratingStats(cookId) {
  return stats(cookId) ?? { count: 0, sum: 0 };
}

/** Tests: stand in rating data until RAT is built. */
export function setRatingStats(fn) {
  stats = fn ?? (() => null);
}

export const rat = { ratingSummary, ratingStats };
export default rat;
EOF
cat > ord/rank.js <<'EOF'
// MOD-06 ORD ranking (ORD-T-12, ORD design 5.6; ORD-WF-06, ORD-RL-04, FR-61, FR-62, ORD-EC-05, Q-27
// default). score = smoothed rating R + new-cook boost B:
//   m = mean of all ratings across cooks (4.0 when there are none)
… (cut; 167 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write ORD reads/routes, register, add settings, test

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord" && cat > reads.js <<'EOF'
// MOD-06 ORD reads (ORD-T-10, -11, -13, -14; ORD design 5.4, 5.5, Section 6; ORD-SEC-01, Q-44, Q-57).
// Cooks see meal codes, counts and dietary needs for their own meals only: no names, phones or
// addresses. Subscribers see their own meals, and an owner also sees the members' meals.

import { db, tx } from '../../core/db.js';
import { now, nowIso } from '../../core/clock.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import { cook } from '../cook/service.js';
import { changeInfo } from '../chg/cutoff.js';
import * as repo from './repo.js';
import { transition } from './status.js';
import { committed } from './capacity.js';
import { rankingRows } from './rank.js';

/** Statuses of meals the cook makes on the day (ORD design 5.4 "to cook"; later statuses were cooked too). */
const COOKED = ['SCHEDULED', 'LOCKED', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'];

function dishOn(cookId, date) {
  return cook.menuFor(cookId, calendar.mondayOf(date))?.days.find((d) => d.date === date)?.dishName ?? null;
}

function isFinal(cookId, date) {
  return calendar.isAtOrAfterCutoff(cook.cutoffAt(cookId, date), now());
}

function needDate(date) {
  if (!calendar.isDate(date)) throw fail('VALIDATION', 'Not a date', { problems: [{ field: 'date', issue: 'must be a date YYYY-MM-DD' }] }, 400);
}
… (cut; 335 lines in full)
```

<details><summary>Result</summary>

```
// MOD-06 ORD module object (ORD design Sections 5–7): routes, jobs (lockMeals, mealIntegrityCheck,
// rebuildRanking) and listeners (diet snapshots, cut-off changes, ranking rebuilds).

import { on } from '../../core/bus.js';
import { ordRoutes } from './routes.js';
import jobs from './jobs.js';
import { rebuildRanking } from './rank.js';
import { setRankScore } from './service.js';
import { rankScore } from './rank.js';
import { addDays, today } from '../../core/calendar.js';
import { refreshDietSnapshots, recomputeCutoffs } from './meals.js';

export default {
  code: 'ord',
  routes: ordRoutes,
  init: () => {
    setRankScore(rankScore); // ORD-T-12 replaces the slot 3 stub
    on('rating.changed', () => rebuildRanking(), 'ord.rebuildRankingOnRating');
    on('setting.changed', (e) => e.payload.key.startsWith('ord.rank.') && rebuildRanking(), 'ord.rebuildRankingOnSetting');
    // SUB design 5.6: HELD and SCHEDULED meals take the new needs; locked meals keep theirs.
    on('diet.changed', (e) => refreshDietSnapshots(e.payload.userId), 'ord.refreshDietSnapshots');
    // ORD-T-08: new cut-offs from tomorrow; today's never moves.
    on('cook.startTimeChanged', (e) => recomputeCutoffs({ cookId: e.payload.cookId, fromDate: e.payload.fromDate }), 'ord.recomputeCutoffs');
    on(
      'setting.changed',
… (cut; 36 lines in full)
```

</details>

**🤖 Claude:**

ORD routes, jobs and ranking are in and all 143 tests still pass. Writing `ord.test.js`.

🔧 **Write** `server/src/modules/ord/ord.test.js` (388 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/ord/ord.test.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Run ORD tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && node --test src/modules/ord/ord.test.js 2>&1 | grep -E "^✖|ℹ (pass|fail|todo)" | head; node --test src/modules/ord/ord.test.js 2>&1 | grep -A7 "^✖ ORD" | grep -v "^✖ ORD.*ms)$" | head -60
```

<details><summary>Result</summary>

```
✖ ORD-TC-26 Capacity check inside the same transaction (10340.460234ms)
ℹ pass 24
ℹ fail 1
ℹ todo 2
✖ failing tests:
✖ ORD-TC-26 Capacity check inside the same transaction (10340.460234ms)
✔ ORD-TC-27 Ranking setting changes record who (3.96741ms)
ℹ tests 27
ℹ suites 0
ℹ pass 24
ℹ fail 1
ℹ cancelled 0
ℹ skipped 0
--
  Error: database is locked
      at runImmediate (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/db.js:64:8)
      at Object.immediate (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/core/db.js:90:12)
      at file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/test/harness.js:178:17
      at Object.build (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/test/harness.js:170:12)
      at subscriber (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/ord/ord.test.js:38:23)
      at TestContext.<anonymous> (file:///Users/coditas/Desktop/AI%20Assignment/Assignment%201/server/src/modules/ord/ord.test.js:370:32)
```

</details>

**🤖 Claude:**

TC-26 fails only because of test set-up: the fixtures write on the main connection while the test holds the write lock. Creating them before taking the lock.

🔧 **Bash** — Fix TC-26 setup and rerun

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/ord/ord.test.js'
s=open(p).read()
old=s[s.index("  const c = factories.build('cook', { ...K, mealsPerDay: 1 });\n  const a = openExtraConnection(dbFile);"):s.index("test('ORD-TC-27")]
new="""  const c = factories.build('cook', { ...K, mealsPerDay: 1 });
  // Everyone's address exists before the lock is taken (fixtures write on the main connection).
  const people = [subscriber(), subscriber(), subscriber()].map((u) => ({ id: u.id, addressId: factories.build('address', { userId: u.id, ...K }).id }));
  const put = (p, conn) =>
    tx.immediate((x) => ord.assignMeal(x, { subscriberId: p.id, cookId: c.id, date: '2027-01-07', addressId: p.addressId, price: cookService.priceSplit(10000) }), conn);
  const a = openExtraConnection(dbFile);
  const b = openExtraConnection(dbFile);
  b.exec('PRAGMA busy_timeout = 0');
  try {
    // A has counted (0 committed) but not inserted yet: it holds the write lock.
    a.exec('BEGIN IMMEDIATE');
    assert.equal(ord.committed(c.id, '2027-01-07', a), 0);
    // B cannot even start its check until A finishes.
    assert.throws(() => put(people[1], b), /locked|busy/i);
    put(people[0], a); // joins A's open transaction
    a.exec('COMMIT');
    assert.throws(() => put(people[2], b), { code: 'CAPACITY_FULL' });
    assert.equal(ord.committed(c.id, '2027-01-07'), 1);
  } finally {
    if (a.isTransaction) a.exec('ROLLBACK');
    a.close();
    b.close();
  }
});

"""
… (cut; 34 lines in full)
```

<details><summary>Result</summary>

```
ℹ pass 25
ℹ fail 0
ℹ todo 2
```

</details>

**🤖 Claude:**

ORD tests pass (25, plus 2 todos that need BKP). Now filling in the cases deferred to ORD-T-10: SUB-TC-28/30 and CHG-TC-27.

🔧 **Bash** — Fill deferred cook-list tests and run all

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/sub/sub.test.js'
s=open(p).read()
s=s.replace("""  // The cook's daily meal list arrives with ORD-T-10 (slot 5); here: every cook route built so far.
  const token = await tokenOf(cookNear);
  const bodies = [];
  for (const p of ['/cook/profile', '/cook/capacity', '/cook/prices', `/cook/menus/2027-01-04`]) {""","""  const token = await tokenOf(cookNear);
  const bodies = [];
  for (const p of ['/cook/profile', '/cook/capacity', '/cook/prices', '/cook/menus/2027-01-04', '/cook/days/2027-01-05', '/cook/days']) {""")
s=s.replace("""test('SUB-TC-30 Diet shown to the cook only for their meals', { todo: "the cook's meal list is ORD-T-10 (slot 5)" }, () => {});""","""test('SUB-TC-30 Diet shown to the cook only for their meals', async () => {
  const u = await subscriber();
  await http.put(api('/me/diet'), { token: u.token, body: { codes: ['SESAME'], note: 'sesame-free kitchen please' } });
  const s = await subscribe(u, { cookId: cookNear.id, dietMismatchAck: true });
  await callback(s.body.checkout);
  const far = await http.get(api('/cook/days/2027-01-05'), { token: await tokenOf(cookFar) });
  assert.equal(far.status, 200);
  assert.ok(!JSON.stringify(far.body).includes('sesame-free'));
  const near = await http.get(api('/cook/days/2027-01-05'), { token: await tokenOf(cookNear) });
  assert.ok(near.body.meals.some((m) => m.note === 'sesame-free kitchen please' && m.diet.includes('SESAME')));
});""")
open(p,'w').write(s)
p='src/modules/chg/chg.test.js'
s=open(p).read()
s=s.replace("""test('CHG-TC-27 Cook does not see the address', { todo: "the cook's daily list is ORD-T-10 (slot 5)" }, () => {});""","""test('CHG-TC-27 Cook does not see the address', async () => {
  at(TUE, '12:00');
  await http.post(api(`/meals/${mealOf(s.s6.id, THU).id}/address`), { token: s.s6.token, body: { addressId: addrB.id } });
  const r = await http.get(api(`/cook/days/${THU}`), { token: await tokenOf(cook1) });
  assert.equal(r.status, 200);
  const text = JSON.stringify(r.body);
  assert.ok(!text.includes(addrB.address));
… (cut; 35 lines in full)
```

<details><summary>Result</summary>

```
ℹ tests 176
ℹ pass 170
ℹ fail 0
ℹ skipped 3
ℹ todo 3
```

</details>

**🤖 Claude:**

All 170 pass. Now the ORD screens: cook Today and Upcoming, ops capacity board and meal detail.

🔧 **Bash** — Write ORD screens and build

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && mkdir -p cook/days && cat > cook/days/TodayPage.jsx <<'EOF'
// ORD-S01 Cook today (ORD-T-16; ORD-WF-04, -05, Q-44, Q-57): final or forecast badge, the dish, a big
// "to cook" count, diet groups ("3 Jain", "2 no peanut"), meal codes for box labels, "Mark all ready".
// No names, phones or addresses are ever sent to the cook (ORD-SEC-01).
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatTime } from '../../shared/format.js';

const DIET = { JAIN: 'Jain', VEG: 'veg', PEANUT: 'no peanut', TREE_NUT: 'no tree nut', DAIRY: 'no dairy', GLUTEN: 'no gluten', SOY: 'no soy', SESAME: 'no sesame', EGG: 'no egg' };
export const dietText = (codes) => (codes.length ? codes.map((c) => DIET[c] ?? c).join(', ') : 'no special needs');
const todayIst = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

export function TodayPage() {
  const { date = todayIst() } = useParams();
  const [day, setDay] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.get(`/cook/days/${date}`).then(setDay, (e) => setError(e.message)), [date]);
  useEffect(() => void load(), [load]);

  async function allReady() {
    setBusy(true);
    try {
      await api.post(`/cook/days/${date}/ready`, {});
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
… (cut; 222 lines in full)
```

<details><summary>Result</summary>

```
✓ built in 1.94s
```

</details>

🔧 **Bash** — Tick ORD tasks and update tracker

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && tick() { f=$1; shift; for id in "$@"; do sed -i '' "s/^- \[ \] \*\*$id\*\*/- [x] **$id**/" $f; done; }; tick MOD-06-daily-orders-capacity/tasks.md ORD-T-07 ORD-T-09 ORD-T-1{0..8}; python3 - <<'EOF'
p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slots 0–4 done (IAM-T-19 waits for slot 8); slot 5 next |","| Status | Slots 0–5 done (IAM-T-19 waits for slot 8); slot 6 next |")
s=s.replace("| 18 | 9 | 7 / 18 |","| 18 | 9 | 18 / 18 |")
s=s.replace("| **97 / 215** |","| **108 / 215** |")
s=s.replace("- [ ] `ord.rankScore()` returns 0.","- [x] `ord.rankScore()` returns 0.")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 5, ORD):**

- `lockMeals` is scheduled `{ everyMinutes: 1 }`, so each minute's run has a `job_run` key (ORD-TC-17, TC-18); the query itself catches up everything overdue.
- Cook day list: "to cook" also counts meals already handed over (`OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED`), so the number does not drop once riders collect; `final` = the day's cut-off has passed.
- Ranking reads ratings through `rat/stub.js` `ratingStats()` (tests stand in data with `setRatingStats`) until RAT-T-03. The cache is rebuilt for all cooks at once, since the mean is shared.
- ORD-TC-13 and TC-23 (backup) are written in `bkp.test.js` (slot 7). `ord.test.js` uses a database file so ORD-TC-04 and TC-26 can open extra connections.

## 3. Stubs to Remove""")
open(p,'w').write(s)
EOF
grep -n "^| 5\b\|^| 5 " TASKS.md
```

<details><summary>Result</summary>

```
20:| 5 | MOD-06 ORD | [tasks](MOD-06-daily-orders-capacity/tasks.md) | 18 | 9 | 18 / 18 |
```

</details>

**🤖 Claude:**

Slot 6 (FIN) next. Reading its test cases.

🔧 **Bash** — Read FIN test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-13-payments-payouts-reconciliation" && sed -n 14,103p test-cases.md; sed -n 75,98p plan.md
```

<details><summary>Result</summary>

```
**Price terms (D-08, D-09, D-19):** `P` cook price, `K = 10% of P` commission, `M = P + K` meal price, `B` backup cook's price.

## 2. Test Data

| Name | Setup |
|---|---|
| `cook1` | `P` = 10000 (₹100), so `K` = 1000, `M` = 11000 |
| `cookB` | Backup cook, `B` = 12000 (₹120) |
| `sub1` | Subscription to `cook1`, 5 meals Mon 2027-01-04 to Fri 2027-01-08, paid 55000 |
| `ref1`, `trial1` | A referrer and a trial user |
| `fin1` | `FINANCE`; `ops1` `OPS` |
| Clock | As stated per case; daily settlement 18:00, payout Monday 10:00 |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| FIN-TC-01 | Successful payment: advance and activation | FIN-AC-01, FIN-WF-01, FIN-SEC-02 | API | P1 | Pending subscription | Signed success webhook | One `ADVANCE` txn 55000; subscription `ACTIVE` |
| FIN-TC-02 | Failed payment: neither | FIN-AC-01, FIN-WF-01 step 3 | API | P1 | Pending subscription | Signed failure webhook | No `ADVANCE`; subscription not active; capacity released; `PAYMENT_FAILED` alert |
| FIN-TC-03 | Delivered meal split | FIN-AC-02, FIN-RL-01, D-09 | API | P1 | Mon meal `DELIVERED` | Run settlement 18:00 | `MEAL_CHARGE` 11000; cook earning 10000; commission 1000; txn sums to 0 |
| FIN-TC-04 | Non-billable meals credited, not charged | FIN-AC-03, FIN-RL-03, D-14, Until Q-13 | API | P1 | Meals `SKIPPED`, `PAUSED`, `FAILED`, `UNFULFILLED` | Settle | No `MEAL_CHARGE`; `NON_BILLABLE_CREDIT` 11000 for each; credit balance +44000 |
| FIN-TC-05 | Late-cancelled meal charged, cook paid in full | FIN-AC-04, D-03, D-11 | API | P1 | Meal `CANCELLED_LATE` | Settle | `MEAL_CHARGE` 11000; cook earns 10000 |
| FIN-TC-06 | Weekly payout = earnings − deductions | FIN-AC-05, FIN-WF-04, FIN-RL-02 | API | P1 | Week: 5 meals settled for `cook1`; one cook-fault deduction 10000 (dispute window closed) | Run payout Mon 10:00; `cook1`: `GET /cook/payouts/:id` | Net 40000; breakdown lists 5 meals, earnings 50000, commission shown, deduction 10000 |
… (cut; 113 lines in full)
```

</details>

🔧 **Bash** — Add note column, reversal and referral posting, FIN settings

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='migrations/013_fin.sql'
s=open(p).read()
s=s.replace("""  idempotency_key TEXT NOT NULL UNIQUE,
  created_at      TEXT NOT NULL,
  created_by      INTEGER REFERENCES user(id)
);
CREATE INDEX ledger_txn_source""","""  idempotency_key TEXT NOT NULL UNIQUE,
  note            TEXT,                    -- reason of a hand-made txn (reversal), FIN-TC-37; not in design 4
  created_at      TEXT NOT NULL,
  created_by      INTEGER REFERENCES user(id)
);
CREATE INDEX ledger_txn_created ON ledger_txn(created_at);
CREATE INDEX ledger_txn_source""")
open(p,'w').write(s)
p='src/modules/fin/ledger.js'
s=open(p).read()
s=s.replace("export function post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy = null, reversalOf = null }, conn) {","export function post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy = null, reversalOf = null, note = null }, conn) {")
s=s.replace("""        `INSERT INTO ledger_txn (type, source_type, source_id, reversal_of, idempotency_key, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(type, sourceType, sourceId, reversalOf, idempotencyKey, nowIso(), createdBy);""","""        `INSERT INTO ledger_txn (type, source_type, source_id, reversal_of, idempotency_key, note, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(type, sourceType, sourceId, reversalOf, idempotencyKey, note, nowIso(), createdBy);""")
s=s.replace("""export const ledger = { post, balance, creditBalance, txnById, txnByKey, txnsBySource, postAdvance };""","""/**
 * REVERSAL (FIN-T-13, FIN-RL-05): a new transaction with every line of the original negated and
 * reversal_of set. A transaction is reversed at most once; a reversal is not itself reversed.
 */
export function reverse(txnId, { reason, createdBy }, conn) {
… (cut; 103 lines in full)
```

<details><summary>Result</summary>

```
118:    if (!orig) throw Object.assign(new Error('Transaction not found'), { code: 'NOT_FOUND' });
119:    if (orig.type === 'REVERSAL') throw Object.assign(new Error('A reversal cannot be reversed'), { code: 'INVALID_STATE' });
```

</details>

🔧 **Bash** — Write FIN settlement

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && python3 - <<'EOF'
p='ledger.js'
s=open(p).read()
s=s.replace("import { assertPaise } from '../../core/money.js';","import { assertPaise } from '../../core/money.js';\nimport { fail } from '../../core/errors.js';")
s=s.replace("throw Object.assign(new Error('Transaction not found'), { code: 'NOT_FOUND' });","throw fail('NOT_FOUND', 'Transaction not found', { txnId });")
s=s.replace("throw Object.assign(new Error('A reversal cannot be reversed'), { code: 'INVALID_STATE' });","throw fail('INVALID_STATE', 'A reversal cannot be reversed', { txnId });")
open(p,'w').write(s)
EOF
cat > settle.js <<'EOF'
// MOD-13 FIN settlement (FIN-T-06, FIN design 4.2, 5.2; FIN-WF-02, FIN-RL-01, -03, D-11, D-14, D-19).
// Each meal with a final status is settled once (settled_at + idempotency key <TYPE>:meal:<id>):
//   billable (chg.billable)  → MEAL_CHARGE  SUB_ADVANCE +M · COOK_PAYABLE −B · REV_COMMISSION −K · BACKUP_DIFF +(B − P)
//   not billable             → NON_BILLABLE_CREDIT  SUB_ADVANCE +M · SUB_CREDIT −M   (fin.nonBillableMode = CREDIT, Q-13)
//   trial meal delivered     → TRIAL_COST  EXP_TRIAL +B · COOK_PAYABLE −B; other trial outcomes post nothing
// P = original cook price, K = commission, M = P + K (frozen on the meal), B = price of the cook who made it.
// The payer's party is the subscription owner (Q-04: one payer). FAILED gets its credit now; the cook's
// unbilled earning follows the incident decision (FIN-T-08, slot 10).

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import * as calendar from '../../core/calendar.js';
import * as settings from '../../core/settings.js';
import { billable } from '../chg/billable.js';
import { ord } from '../ord/service.js';
import { post } from './ledger.js';

export const FINAL = ['DELIVERED', 'CANCELLED_LATE', 'SKIPPED', 'PAUSED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS'];
/** Statuses final before the day is over: a cancelled meal never changes again. */
const FINAL_EARLY = ['DELIVERED', 'CANCELLED_LATE', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS'];

… (cut; 131 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write FIN payouts

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && cat > payouts.js <<'EOF'
// MOD-13 FIN payouts (FIN-T-10, FIN-T-11; FIN design 5.4; FIN-WF-04, FIN-RL-02, FIN-EC-03, Q-17 default).
// Weekly (fin.payoutDay at fin.payoutTime, default Monday 10:00) for the previous Monday 00:00 –
// Sunday 23:59 IST, per cook:
//   carriedIn  = owed at the start of the week = −(COOK_PAYABLE balance before period start)
//   earnings   = credits to COOK_PAYABLE in the week (MEAL_CHARGE, TRIAL_COST, COOK_EARNING_UNBILLED)
//   deductions = FAULT_DEDUCTION debits in the week
//   adjustments = any other COOK_PAYABLE movement in the week except payouts (reversals)
//   net        = max(0, carriedIn + earnings − deductions + adjustments − PENDING payouts not yet paid)
// net 0 → SKIPPED_ZERO; a negative balance carries forward by itself (FIN-EC-03). Finance pays by bank
// transfer outside Dabba and records the reference → PAYOUT txn (COOK_PAYABLE +N · CASH −N).

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { publish } from '../../core/bus.js';
import { fail } from '../../core/errors.js';
import * as calendar from '../../core/calendar.js';
import * as settings from '../../core/settings.js';
import { post } from './ledger.js';

const EARNING_TYPES = ['MEAL_CHARGE', 'TRIAL_COST', 'COOK_EARNING_UNBILLED'];
const startOf = (date) => calendar.at(date, '00:00').toISOString();

/** The Monday–Sunday week before the run date. */
export function periodBefore(runDate) {
  const thisMonday = calendar.mondayOf(runDate);
  const start = calendar.addDays(thisMonday, -7);
  return { start, end: calendar.addDays(start, 6) };
}

… (cut; 213 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

<details><summary>📦 Context summary (conversation was compacted at 23:34)</summary>

This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.

Summary:
1. Primary Request and Intent:
   - Project: **Dabba**, a home-cook lunch subscription marketplace, in `/Users/coditas/Desktop/AI Assignment/Assignment 1/`. Documents are in `modules/`. Code is in `server/` (Express + node:sqlite) and `web/` (React + Vite). The parent repo (`..`) holds a different project (Interview Tracking System); do not mix them or reuse its code.
   - Earlier user commands, in order:
     - `/build-module mod-1`
     - `/spec-conformance-review mod-1`
     - `/build-module` (no args; built MOD-02)
     - `/spec-conformance-review mod-2`
     - **"build rest of the modules"**: the current request.
   - Build order for the remaining slots:
     - slot 3: MOD-03 SUB, plus PRM-T-01, ORD-T-01–06, FIN-T-01–04 (done)
     - slot 4: MOD-05 CHG (done)
     - slot 5: MOD-06 ORD rest (done)
     - slot 6: MOD-13 FIN T-05–T-07, T-09–T-13, T-15, T-16 (next)
     - slot 7: MOD-07 BKP
     - slot 8: MOD-08 DLV, plus IAM-T-19
     - slot 9: MOD-09 BOX
     - slot 10: MOD-10 CMP, plus FIN-T-08
     - slot 11: MOD-04 PRM T-02–T-11
     - slot 12: MOD-11 RAT
     - slot 13: MOD-12 OPS, plus FIN-T-14, FIN-T-17
   - Build-module skill rules:
     - Work task by task myself. **No subagents** (also a saved memory).
     - Every behaviour traces to RL/WF/EC/AC/SEC/D-xx or a DESIGN.md §9 default. Anything undocumented is marked `// TBD Q-xx` or `// Analyst proposal` and reported.
     - Open-question values are settings in `server/seed/settings.js`, read with `settings.get()` at call time.
     - Each new file gets a header comment naming the module and design sections.
     - Run `npm test` after each task. Tick `tasks.md` only when the code is in and tests pass. Update the progress table in `modules/TASKS.md`.
     - Tests: one `test()` per `<CODE>-TC-nn`, named `'<CODE>-TC-nn <title>'`, using the harness and fake clock. Web cases are not automated.
     - At the end of each slot: migrate and seed:reset on a scratch DB, then a short report in the skill format (Built / Pulled forward / Left for later; Tests; Files; Settings added; Things the documents did not settle; Not automated), suggesting `spec-conformance-review` next.
     - **Do not commit unless the user asks.**
   - Earlier user decisions:
     - SC-01: the cook profile is created by a listener after commit.
     - Activation does not require a menu.
   - CLAUDE.md editing rules:
     - Modules add no requirements.
     - New open questions continue after Q-61 and go in MODULES.md §5.2 (Q-62 onward have only been suggested so far).
     - Interim defaults go in DESIGN.md §9.
   - Privacy: never share the user's email ([email removed]) or personal details with external services.

2. Key Technical Concepts:
   - node:sqlite (synchronous).
     - `tx.immediate(fn, conn)` runs BEGIN IMMEDIATE, joins an open tx when nested, and refuses `await` inside.
     - `afterCommit` hooks run after the outermost commit and are dropped on rollback.
   - `bus.publish(type, payload, conn)` writes a `domain_event` row; handlers dispatch after commit. `bus.on(type, fn, name)`.
   - `core/jobs.js`:
     - Schedules: `{everyTick}`, `{everyMinutes:n}` (run key per minute slot), `{daily:'HH:MM'}`, `{weekly:{day,time}}`, `{monthly}`.
     - Run keys are stored in `job_run`. `tick()` runs everything due.
   - `core/settings.js`: `get`, `set(key, value, byUserId)` publishes `setting.changed`. Types: int, number, bool, string (with pattern), time, enum (`values`), list, json.
   - `core/errors.js`:
     - `AppError(code,status,details,msg)`, `fail(code,msg,details,status)`, `validate(schema, body)` (drops unknown fields).
     - Codes: VALIDATION 400, UNAUTHENTICATED 401, FORBIDDEN 403, NOT_FOUND 404; CAPACITY_FULL / AFTER_CUTOFF / DUPLICATE / INVALID_STATE / CAPACITY_BELOW_COMMITTED 409; NOT_WORKING_DAY / TRIAL_NOT_ELIGIBLE / DIET_MISMATCH 422. Unknown codes default to 422.
   - Auth: `auth()`, `guard(...roles)`; `req.user = {id, role, app, sessionId}`.
   - Clock and calendar:
     - clock: `now`, `nowIso`, `istToUtc`.
     - calendar: `today`, `isDate`, `isWorkingDay`, `addDays`, `daysBetween`, `workingDays(from,to)`, `nextWorkingDay`, `onOrNextWorkingDay`, `monthBounds`, `monthOf`, `nextMonthBounds`, `mondayOf`, `cutoffAt` (returns a Date), `isAtOrAfterCutoff`.
   - Other core helpers:
     - geo: `distanceKm` (rounded to 0.1 km).
     - money: `percentOf`, `rupeesToPaise`, `assertPaise`.
     - notify: `send(userId, {kind,title,body,refType,refId}, conn)`.
     - phone: `normalizePhone`.
   - Module object: `{code, routes, init, jobs}`. Registry in `server/src/modules/index.js` is `[iam, cook, sub, chg, ord, fin]`.
   - Express 5. `app.js` now captures `req.rawBody` via the `express.json` `verify` option.
   - Business rules:
     - Money in integer paise. Commission is 10% on top of the cook's price (D-09).
     - Price = per meal × working days (D-08). The price is frozen per subscription (D-12).
     - Cut-off = start − 15 min; a request at the cut-off is late (D-10).
     - Working days are Mon–Fri; holidays are not excluded (D-16).
   - Meal status machine (ORD design 4.1):
     - Only `ord.transition` writes the status.
     - COMMITTED statuses: HELD, SCHEDULED, LOCKED, READY, OUT_FOR_DELIVERY, DELIVERED, FAILED, CANCELLED_LATE.

3. Files and Code Sections (created or modified in this and earlier sessions):
   - **Migrations:**
     - `000_core.sql`, `001_iam.sql`, `002_cook.sql` (added `prev_start_time`, `start_time_from`).
     - `003_sub.sql`:
       - Tables: saved_address (with `deleted_at`), dietary_need, dietary_note, subscription, subscription_member, subscription_purchase, group_invite.
     - `004_prm.sql`:
       - Tables: trial, trial_identity, trial_refusal, referral_code, referral.
     - `005_ord.sql`:
       - `meal` with `UNIQUE(subscriber_id,date)` and `UNIQUE(date,code)`; meal_event (append-only, no FK); cook_rank.
     - `006_chg.sql`:
       - pause; meal_change (append-only, no FK on meal_id).
     - `013_fin.sql`:
       - Tables: payment, payment_event (append-only), refund, ledger_txn and ledger_line (append-only), payout, cook_bank, rider_liability.
   - **`seed/settings.js` keys:**
     - Core and earlier modules: cutoff.minutesBeforeCooking 15, iam.otpTtlSeconds 300, cook.defaultCookingStartTime, cook.menuPublishDeadline, cook.dietCapabilityCodes.
     - SUB: sub.searchRadiusKm 5 (number), sub.paymentHoldMinutes 15, sub.renewOfferFromDay 25.
     - CHG: chg.pauseMaxWorkingDays 20.
     - ORD: ord.rank.priorWeight 5, ord.rank.newCookBoost 0.5, ord.rank.newCookDays 30.
     - FIN: fin.commissionPercent 10, fin.gateway enum ['MOCK'] default MOCK.
   - **`src/core/settings.js`:** fix so that `cache = null` is set inside the tx before commit, so `setting.changed` listeners read the new value.
   - **`src/core/payments/`:**
     - `mock.js`:
       - `sign` uses HMAC-SHA256 with secret env `DABBA_MOCK_GATEWAY_SECRET` (default 'dabba-dev-mock-gateway-secret'); header `x-mock-signature`.
       - `createOrder` (orderId derived from the key hash), `verifyWebhook` → `{ok, event}`, `refund`, `callback({orderId,result:'SUCCESS'|'FAILURE',amountPaise})` → `{rawBody, headers}`.
     - `index.js`: `gateway(name=settings fin.gateway)`, `registerGateway`.
   - **COOK (`src/modules/cook/`):**
     - `service.js`:
       - Imports `maxCommittedFrom` from `../ord/capacity.js` (the stub is removed).
       - `withActivation` deactivates the profile when it becomes incomplete.
       - `activeCooks` requires lat/lng to be set.
       - `startTimeOn(p,date)`; `updateProfile` records the start-time change from tomorrow and publishes `cook.startTimeChanged {cookId, fromDate}`.
       - New `isTakingOrders(cookId, conn)`.
       - Export `cook = {capacityOn, currentPrice, priceSplit, cutoffAt, startTimeOn, dietMatches, menuFor, activeCooks, ensureProfile, isTakingOrders, profileOf}`.
     - `routes.js`: `/cooks/:id` calls `next('route')` for a non-numeric id, so `/cooks/search` reaches SUB.
     - `cook.test.js`: uses real `meal` factory fixtures instead of `setStub`; adds two extra tests (review SC-01 location cleared → INACTIVE; SC-02 start time applies from tomorrow).
   - **RAT stub (`src/modules/rat/stub.js`):**
     - `ratingSummary(cookId)`, `ratingStats(cookId)` → `{count,sum}`, and `setRatingStats(fn)` as a test override.
     - To be replaced by RAT-T-03 in slot 12.
   - **ORD (`src/modules/ord/`):**
     - `repo.js`:
       - `COMMITTED`, `mealById`, `mealByCode`, `mealOf`, `countCommitted`, `committedByDayFrom`, `maxSequence`, `insertMeal`.
       - `writeStatus` (only these extra columns are allowed: ready_at, rider_arrived_at, picked_up_at, delivered_at, delivered_to, rider_id).
       - `insertEvent`, `eventsOf`, `heldOfPurchase`, `deleteHeldOfPurchase`, `setCook`, `setAddress`, `setCutoff`, `setDietSnapshot`, `setSettled`.
       - `list({subscriberIds,cookId,date,from,to,status,riderId,subscriptionId,purchaseId})`.
     - `status.js`: `ALLOWED` table, `FINAL`, `canMove`, `transition(mealId, to, {actorId, source, note, set, conn})`. It writes a meal_event and publishes `meal.statusChanged {mealId, from, to, source, date, cookId}`.
     - `capacity.js`:
       - `setUnavailabilityCheck` (hook for BKP), `committed`, `spare`, `maxCommittedFrom`.
       - `tryAssign(conn, cookId, date, {forBackup, allowAfterCutoff})` throws INVALID_STATE (cook not active / unavailable), AFTER_CUTOFF, or CAPACITY_FULL (`details.dates`).
       - `holdMeal(conn, {subscriptionId,purchaseId,subscriberId,cookId,date,addressId,price,actorId})`: checks working day, checks one meal per person per day (DUPLICATE), then inserts HELD.
       - `confirmHeld`, `releaseHeld`, `assignMeal` (SCHEDULED, source PRM), `reschedule(conn, mealId, {actorId, source})`.
       - `moveToCook(conn, mealId, newCookId, {method, actorId, source, allowAfterCutoff=true})` sets the new cook price and cut-off and writes a same-status event.
       - `setDayAddress`.
     - `meals.js`:
       - `cookCode`: (id×7919 mod 32^4) in Crockford base32.
       - `nextCode`, `dietSnapshot`, `refreshDietSnapshots`.
       - `recomputeCutoffs({cookId, fromDate})` for HELD, SCHEDULED, SKIPPED and PAUSED meals (ORD-T-08).
     - `rank.js`:
       - `computeAll` (default mean 4.0), `rebuildRanking` (all cooks), `rankScore` (cached), `rankingRows`.
     - `jobs.js`:
       - `ord.lockMeals` `{everyMinutes:1}` publishes `meal.locked`.
       - `ord.mealIntegrityCheck` daily 00:05 publishes `meal.gap`.
       - `ord.rebuildRanking` daily 00:15.
     - `reads.js`:
       - `cookDay(cookId, date)`: final, cutoffAt, dish, toCook, capacity, byStatus, dietGroups, meals with keys code/status/diet/note/readyAt/backupFor.
       - `cookDays`, `markReady` (only on today; LOCKED→READY with ready_at), `subscriberMeals`, `opsMeals`, `opsMeal` (events + changes + address), `opsCapacity({date, days})`, `opsRanking`.
     - `routes.js`: GET /cook/days, /cook/days/:date; POST /cook/days/:date/ready; GET /meals (SUBSCRIBER); /ops/meals (OPS); /ops/meals/:id (OPS, FINANCE); /ops/capacity, /ops/ranking (OPS).
     - `service.js`: `ord` object (transition, canMove, FINAL, tryAssign, wrappers, committed, spare, maxCommittedFrom, setUnavailabilityCheck, refreshDietSnapshots, rankScore, mealById, mealOf, meals, events, setSettled) and `setRankScore`.
     - `index.js`:
       - Wires routes and jobs, `setRankScore(rankScore)`.
       - Listeners: rating.changed and ord.rank.* setting changes → rebuild ranking; diet.changed → refresh snapshots; cook.startTimeChanged and the cutoff.minutesBeforeCooking setting → recomputeCutoffs from tomorrow.
     - `ord.test.js`: uses a file DB in tmpdir; TC-13 and TC-23 are todo (BKP).
   - **SUB (`src/modules/sub/`):**
     - `repo.js`: addresses (soft delete, `addressInUse`), diet, subscriptions, `overlapping`, `subscriptionsOfUser`, `listSubscriptions`, members, purchases, `expiredHolds` (`<=`), `pendingCredit`, invites, `hasAccepted`.
     - `purchase.js`:
       - `availableCredit` = creditBalance − pendingCredit.
       - `holdMeals(conn, sub, purchaseId, members)` collects full dates (CAPACITY_FULL) and duplicates.
       - `onPurchasePaid(purchaseId, {paymentId, cashPaise, conn})` posts ADVANCE and publishes `subscription.activated {subscriptionId, purchaseId, kind, ownerId, cookId, memberIds, renewedFromId}`.
       - `onPurchaseFailed(purchaseId, {reason})` publishes `subscription.purchaseReleased`.
       - `expireHolds`, `reholdAndActivate` (late success).
     - `quote.js`: `firstOpenDay`, `period`, `quote({ownerId, cookId, members, startDate, price, conn})`.
     - `service.js`:
       - Addresses, diet (`dietCodes` = capabilities without NO_; JAIN adds VEG; publishes diet.changed).
       - `search`: radius, spareNext5, dietMatch, rank order, full cooks last.
       - `getQuote`.
       - `subscribe`: radius check (400), accepted-invite check, DIET_MISMATCH 422, overlap DUPLICATE 409, `createWithHold`, `handOff` (credit-only activates immediately, else `createPayment` with key `purchase:<id>`).
       - `addMember` (ADD_MEMBER purchase at the frozen price), `mySubscriptions`, `subscriptionDetail` (meals include `changeInfo`).
       - `renew` (from sub.renewOfferFromDay, at the current price), `endSubscriptions`, `opsList`, `opsEnd` (SCHEDULED meals before cut-off → CANCELLED_BY_OPS; ENDED / OPS_ENDED).
       - Export `sub = {subscriptionById, memberOf, membersOf, addressById, dietOf}`.
     - `groups.js`: 32-byte token, sha256 hash stored, 72 h expiry, phone-bound; every invalid case returns 404.
     - `jobs.js`: `sub.expireHolds` (everyTick), `sub.endSubscriptions` (00:10).
     - `routes.js`, `index.js`.
     - `sub.test.js`: TC-01 to TC-30, all real tests now.
   - **CHG (`src/modules/chg/`):**
     - `cutoff.js`: `isBeforeCutoff`, `changeInfo`.
     - `billable.js`: `billable(meal)` and `cookEarns(meal, {cookAtFault})`.
     - `repo.js`.
     - `service.js`: `run` pipeline that records refusals; skip, unskip, changeAddress (OUT_OF_AREA 422), undoAddress, lateCancel (CHARGE_NOT_CONFIRMED 422 with chargePaise), changesOf, opsChanges, `mealDto`.
     - `pause.js`: createPause with paused / notPaused reasons (AFTER_CUTOFF, NO_MEAL, ALREADY_PAUSED, status); resumePause returning resumed / full / late; status ENDED_EARLY.
     - `routes.js`, `index.js`.
     - `chg.test.js`: cook1 capacity 30; TC-26 is todo (DLV).
   - **FIN (`src/modules/fin/`):**
     - `ledger.js`:
       - ACCOUNTS list.
       - `post({type, sourceType, sourceId, lines, idempotencyKey, createdBy, reversalOf}, conn)` refuses an unbalanced or empty txn and returns the existing txn for a repeated key.
       - `balance(account, partyId, {before})`, `creditBalance`, `txnById`, `txnByKey`, `txnsBySource`.
       - `postAdvance({purchase, ownerId, paymentId, cashPaise})` with key `ADVANCE:purchase:<id>`; source PAYMENT, or PURCHASE when paid by credit alone.
     - `payments.js`:
       - `createPayment({purchaseId, idempotencyKey})`.
       - `handleWebhook(name, headers, rawBody)`: bad signature → stored and 400; duplicate event → no-op.
       - Success → onPurchasePaid. If the purchase is EXPIRED or FAILED → `lateSuccess` after commit: reholdAndActivate, else `refundInFull` (refund row requested_by 0, payment REFUNDED, notify, publish `payment.lateRefunded`).
       - Failure → onPurchaseFailed and publish `subscription.paymentFailed`.
       - `paymentStatus`, `paymentByOrderId`.
     - `routes.js`: webhook, GET /payments/:id, mock checkout page GET/POST `/payments/mock/checkout/:orderId[/pay|fail]`.
     - `service.js` (fin object), `index.js`.
   - **`test/harness.js` factories:**
     - user, cook.
     - `address({userId, lat, lng, …})`.
     - `meal({cookId, date, status, subscriberId, addressId, subscriptionId, trialId, cookPricePaise, diet})`: a fixture row.
     - `subscription({cookId, ownerId, memberIds, startDate, addressId, dietMismatchAck=true, pay})`: real subscribe, then onPurchasePaid.
   - **Seed:** `seed/sub.js` with KITCHEN_OF mapping; 6 subscriptions (including a group of 3). `seed/index.js` includes the sub step.
   - **Web:**
     - `web/src/customer/sub/`: errors.js, AddressesPage, DietPage, FindCooks, CookPage, SubscribePage, PaymentPage, SubscriptionsPage (list and detail with DaySheet and PauseForm), GroupPage and JoinPage. `customer/routes.jsx` updated.
     - `customer/meals/`: DaySheet.jsx, PauseForm.jsx.
     - `cook/days/`: TodayPage.jsx, UpcomingPage.jsx; `cook/routes.jsx` updated.
     - `ops/subscriptions/SubscriptionsList.jsx`.
     - `ops/meals/`: MealChanges.jsx, CapacityBoard.jsx, MealDetail.jsx (MealsList, MealDetail). `ops/routes.jsx` nav: Users, Cooks, Subscriptions, Changes, Meals, Capacity.
     - `cook/MapPin.jsx` gained a `hint` prop.
   - **Docs:**
     - Ticked in tasks.md: SUB-T-01–19, CHG-T-01–15, ORD-T-01–18, FIN-T-01–04, PRM-T-01.
     - `modules/TASKS.md`:
       - Status "Slots 0–5 done (IAM-T-19 waits for slot 8); slot 6 next".
       - Counts: SUB 19/19, CHG 15/15, ORD 18/18, FIN 4/17, PRM 1/11; total 108/215.
       - Stubs maxCommittedFrom and rankScore ticked as removed.
       - Build notes added for slots 3, 4 and 5.

4. Errors and fixes:
   - The SEED_USERS shape uses `staff` filtered by role COOK, not `.cooks`. Fixed.
   - Seed addresses were too far from their cooks. Fixed with the KITCHEN_OF mapping.
   - Late-success handling inside the webhook tx was rolled back to a savepoint, which left stale after-commit hooks. Moved to a separate transaction after commit.
   - SUB tests:
     - Pending holds from other tests skewed the TC-17 count. Fixed by subtracting held meals.
     - The ops session expired after a clock jump (12 h TTL). Fixed by logging in after the clock change.
     - TC-21's endSubscriptions ended sub1's subscription, which broke TC-24. TC-24 now uses sub2.
     - cookNear capacity was raised to 50.
   - CHG tests: a cook built at a later clock had no price at Sunday, so the cook is now built after setting the clock. cook1 capacity raised to 30.
   - Core settings cache bug (listeners read stale values). Fixed.
   - ORD-TC-26: fixtures wrote on the main connection while another connection held the lock. Fixed by pre-creating addresses.
   - Doc conflicts to report:
     - meal.code UNIQUE vs daily sequence (built UNIQUE(date, code)).
     - SUB-TC-19 says 400 vs design 422 DIET_MISMATCH.
     - SUB-TC-19 field name `acceptDietMismatch` vs design `dietMismatchAck` (used `dietMismatchAck`).
     - CHG test-cases cook1 capacity 10 (needed 30 in tests).
   - Analyst choices to report:
     - Invites bound to the phone.
     - Soft-deleted addresses.
     - Pause reason NO_MEAL and resume `late[]`.
     - "to cook" count includes handed-over meals.
     - Late cancel without confirm is recorded as refused.
     - Recompute cut-offs for SKIPPED and PAUSED meals too.
     - Late refund `requested_by` 0.

5. Problem Solving: Checks run:
   - Last full `npm test`: 176 tests, 170 pass, 0 fail, 3 skipped, 3 todo. Todos: CHG-TC-26 (DLV), ORD-TC-13 and TC-23 (BKP). Skipped: IAM-TC-07, COOK-TC-08 and TC-26 (web).
   - ORD tests alone: 25 pass, 2 todo.
   - Web `npm run build` succeeded after the ORD screens.
   - Seed on a scratch DB (`/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite`) was run twice before CHG/ORD:
     - First run created 6 subscriptions, 8 members, 88 SCHEDULED meals and 6 ADVANCE txns.
     - Second run created nothing (idempotent).
     - Not re-run since migration 006 was added.

6. All user messages:
   - "/build-module mod-1"
   - "/spec-conformance-review mod-1"
   - "/build-module" (no args)
   - AskUserQuestion answers: SC-01 → "Listener after commit (Recommended)"; activation → "Menu not required (Recommended)"
   - "/spec-conformance-review mod-2"
   - "build rest of the modules"

7. Pending Tasks:
   - Slot 6 FIN: T-05 (already built; needs its test), T-06 settle (settleDay at fin.dailySettlementTime 18:00 and a meal.statusChanged listener using chg.billable), T-07 settings (nonBillableMode, dailySettlementTime, payoutDay, payoutTime), T-09 rewards, T-10 payouts, T-11 cook payouts and bank, T-12 refunds, T-13 reversals, T-15 reads and CSV, T-16 screens. Also complete CHG-TC-11 and TC-19 money checks.
   - Then slots 7–13 (BKP with `ord.setUnavailabilityCheck` and ORD-TC-13/23; DLV with IAM-T-19 and CHG-TC-26; BOX; CMP with FIN-T-08; PRM; RAT replacing the rat stub; OPS with FIN-T-14 and FIN-T-17 and replacing the "alerts not raised" stub).
   - Per slot: tests, tick tasks, update TASKS.md, and report.
   - Run migrate and seed:reset on a scratch DB again.
   - Record the suggested open questions (Q-62+) in MODULES.md §5.2 and DESIGN.md §9.
   - Produce slot reports. Do not commit.

8. Current Work: Slot 5 (MOD-06 ORD rest) was just finished:
   - ORD-T-07, 09–18 were ticked.
   - TASKS.md was updated: ORD 18/18, total 108/215, rankScore stub ticked, slot 5 build notes added. The last command confirmed the line `| 5 | MOD-06 ORD | … | 18 / 18 |`.
   - The next slot is 6 (MOD-13 FIN).

9. Optional Next Step: Continue the user's request "build rest of the modules" with slot 6 (MOD-13 FIN):
   1. Re-read the FIN spec, test-cases and plan rows T-05 to T-17.
   2. Add the FIN settings (T-07).
   3. Build settle.js (T-06), rewards (T-09), payouts (T-10, T-11), refunds (T-12), reversals (T-13), routes and CSV (T-15), and screens (T-16).
   4. Write fin.test.js for the cases available now, including the late-success refund test.
   5. Tick tasks, update TASKS.md, then move on to slot 7 (BKP).

If you need specific details from before compaction (like exact code snippets, error messages, or content you generated), read the full transcript at: /Users/coditas/.claude/projects/-Users-coditas-Desktop-AI-Assignment-Assignment-1/92af73c4-e453-4526-9391-ea4d3fb7ae2b.jsonl
Continue the conversation from where it left off without asking the user any further questions. Resume directly — do not acknowledge the summary, do not recap what was happening, do not preface with "I'll continue" or similar. Pick up the last task as if the break never happened.

The messages after this summary are the most recent messages from before compaction, kept verbatim. The summary was written without seeing them, so something it says has not happened yet may already have happened in them.

</details>

**🤖 Claude:**

Checking a few core APIs I used (calendar `at`, job schedule forms, payout table columns).

🔧 **Bash** — Inspect core APIs and FIN tables

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "^export" src/core/calendar.js src/core/clock.js; grep -n "daily\|weekly\|typeof" src/core/jobs.js | head -30; sed -n '/CREATE TABLE payout/,/);/p;/CREATE TABLE refund/,/);/p;/CREATE TABLE cook_bank/,/);/p;/CREATE TABLE rider_liab/,/);/p' migrations/013_fin.sql; grep -n "ACCOUNTS" -A12 src/modules/fin/ledger.js | head -16
```

<details><summary>Result</summary>

```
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
src/core/calendar.js:112:export function onOrNextWorkingDay(date) {
src/core/calendar.js:117:export function monthBounds(date) {
src/core/calendar.js:125:export function monthOf(date) {
src/core/calendar.js:131:export function nextMonthBounds(date) {
src/core/calendar.js:136:export function mondayOf(date) {
src/core/calendar.js:142:export function at(date, time) {
src/core/calendar.js:151:export function cutoffAt(date, cookingStartTime, minutesBefore) {
src/core/calendar.js:158:export function isAtOrAfterCutoff(cutoff, instant = now()) {
src/core/calendar.js:162:export const calendar = {
src/core/calendar.js:184:export default calendar;
src/core/clock.js:7:export const IST_OFFSET_MINUTES = 330;
src/core/clock.js:13:export function now() {
… (cut; 102 lines in full)
```

</details>

**🤖 Claude:**

Now the design sections for refunds, reconciliation and the API.

🔧 **Bash** — Read FIN design 5.5 through 6

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-13-payments-payouts-reconciliation" && grep -n "^## \|^### " design.md; awk '/^### 5.5/,/^## 7/' design.md
```

<details><summary>Result</summary>

```
11:## 1. Summary
15:## 2. Spec Deltas (v0.3)
26:## 3. Interim Defaults
40:## 4. Data Model
111:### 4.1 Accounts
124:### 4.2 Postings (P = original cook price, K = commission, M = P + K, B = price of the cook who made it)
142:## 5. Logic
144:### 5.1 Advance payment (FIN-WF-01)
152:### 5.2 Settle meals (FIN-WF-02)
158:### 5.3 Incidents (FIN-WF-03)
161:### 5.4 Weekly payout (FIN-WF-04)
171:### 5.5 Month-end reconciliation (FIN-WF-05)
188:### 5.6 Credit and refunds
192:## 6. API
209:## 7. Events and Jobs
221:## 8. Screens
233:## 9. Security
245:## 10. Acceptance Criteria → Tests
259:## 11. Open Items
### 5.5 Month-end reconciliation (FIN-WF-05)
`GET /fin/reconciliation?month=YYYY-MM` (also run by job `monthEnd` on the 1st; any failure raises `RECON_MISMATCH`). All sums in paise; displayed in rupees.

| Check | Must hold |
|---|---|
| R-0 | Every `ledger_txn` has lines summing to 0 |
… (cut; 58 lines in full)
```

</details>

🔧 **Bash** — Read FIN postings, events, plan rows, current routes and refund code

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-13-payments-payouts-reconciliation" && sed -n 111,141p design.md; awk '/^## 7/,/^## 10/' design.md; grep -n "T-0[5-9]\|T-1[0-7]" plan.md | head -20; cd ../../server && cat src/modules/fin/routes.js | head -60; grep -n "export\|refund" src/core/payments/mock.js | head; grep -n "lateRefund\|refundInFull" -A30 src/modules/fin/payments.js | head -60
```

<details><summary>Result</summary>

```
### 4.1 Accounts

| Account | Kind | Meaning |
|---|---|---|
| `CASH` | asset | Money at the gateway / bank |
| `SUB_ADVANCE` (per subscriber) | liability | Prepaid lunches not yet settled |
| `SUB_CREDIT` (per subscriber) | liability | Dabba credit balance |
| `COOK_PAYABLE` (per cook) | liability | Owed to the cook |
| `REV_COMMISSION` | income | 10% commission |
| `BACKUP_DIFF` | income (−) / cost (+) | D-19 difference |
| `EXP_COMPENSATION`, `EXP_TRIAL`, `EXP_REFERRAL`, `EXP_FAILED_MEAL` | cost | Dabba's costs |
| `REC_FAULT` | contra-cost | Fault deductions recovered from cooks |

### 4.2 Postings (P = original cook price, K = commission, M = P + K, B = price of the cook who made it)

| Txn | Trigger | Lines (Dr +, Cr −) |
|---|---|---|
| `ADVANCE` | Payment succeeded (gross G, credit used C, cash D) | CASH +D · SUB_CREDIT +C · SUB_ADVANCE −G |
| `MEAL_CHARGE` | Meal final and billable (`DELIVERED`, `CANCELLED_LATE`) | SUB_ADVANCE +M · COOK_PAYABLE(cook) −B · REV_COMMISSION −K · BACKUP_DIFF +(B − P) |
| `NON_BILLABLE_CREDIT` | `SKIPPED`, `PAUSED`, `FAILED`, `UNFULFILLED`, `CANCELLED_BY_OPS` | SUB_ADVANCE +M · SUB_CREDIT −M |
| `COOK_EARNING_UNBILLED` | `FAILED` with fault ≠ COOK (MOD-10) | EXP_FAILED_MEAL +B · COOK_PAYABLE −B |
| `TRIAL_COST` | Trial meal `DELIVERED` | EXP_TRIAL +B · COOK_PAYABLE −B |
| `COMPENSATION` | Incident decided on a billed meal | EXP_COMPENSATION +M · SUB_CREDIT −M |
| `FAULT_DEDUCTION` | Cook-fault incident `CLOSED` (no dispute, or upheld) | COOK_PAYABLE +X · REC_FAULT −X |
| `REFERRAL_REWARD` | MOD-04 | EXP_REFERRAL +R · SUB_CREDIT −R |
… (cut; 194 lines in full)
```

</details>

🔧 **Bash** — Read payment table, FIN routes rest, index and service

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n '/CREATE TABLE payment (/,/);/p' migrations/013_fin.sql; sed -n 60,140p src/modules/fin/routes.js; cat src/modules/fin/index.js src/modules/fin/service.js; grep -n "gatewayFor\|^export\|^import" src/modules/fin/payments.js
```

<details><summary>Result</summary>

```
CREATE TABLE payment (
  id                 INTEGER PRIMARY KEY,
  purchase_id        INTEGER NOT NULL REFERENCES subscription_purchase(id),
  gateway            TEXT NOT NULL,
  gateway_order_id   TEXT UNIQUE,
  gateway_payment_id TEXT UNIQUE,
  amount_paise       INTEGER NOT NULL CHECK (amount_paise > 0),
  status             TEXT NOT NULL CHECK (status IN ('CREATED','SUCCEEDED','FAILED','REFUNDED','PARTIALLY_REFUNDED')),
  idempotency_key    TEXT NOT NULL UNIQUE,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);
        req.params.result === 'pay' ? 'Payment sent' : 'Payment failed',
        `<p>You can go back to Dabba now.</p><p><a href="/customer/payment/${p.id}">Back to Dabba</a></p>`,
      ),
    );
  });

  return r;
}
// MOD-13 FIN module object (FIN design Sections 5–7). Slot 3 builds FIN-T-01 – T-04: ledger core,
// gateway adapter with the mock gateway, payments and the signed webhook.

import { finRoutes } from './routes.js';

… (cut; 53 lines in full)
```

</details>

**🤖 Claude:**

Moving the referral reward into `rewards.js` as the plan names it, then writing refunds and reads.

🔧 **Bash** — Write rewards and refunds

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && python3 - <<'EOF'
p='ledger.js'
s=open(p).read()
a=s.index("/** REFERRAL_REWARD (FIN-T-09")
b=s.index("export const ledger =")
s=s[:a]+s[b:]
s=s.replace(", reverse, postReferralReward };",", reverse };")
open(p,'w').write(s)
EOF
cat > rewards.js <<'EOF'
// MOD-13 FIN referral rewards (FIN-T-09; FIN design 4.2 REFERRAL_REWARD; FR-08, PRM-RL-03).
// Called by MOD-04 PRM when a referral qualifies: Dabba credit to one person (EXP_REFERRAL +R ·
// SUB_CREDIT −R). The amount comes from PRM's setting; one reward per referral and person.

import { post } from './ledger.js';

export function postReferralReward(referralId, toUserId, amountPaise, conn) {
  return post(
    {
      type: 'REFERRAL_REWARD',
      sourceType: 'REFERRAL',
      sourceId: referralId,
      idempotencyKey: `REFERRAL_REWARD:referral:${referralId}:${toUserId}`,
      lines: [
        { account: 'EXP_REFERRAL', amountPaise },
        { account: 'SUB_CREDIT', partyId: toUserId, amountPaise: -amountPaise },
      ],
    },
    conn,
  );
… (cut; 131 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

**🤖 Claude:**

The default key based on credit balance wouldn't actually dedupe (the balance changes after the first refund). Fixing: dedupe only when the client sends a key; otherwise the credit cap is the guard.

🔧 **Bash** — Fix refund key; list SUB repo helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && python3 - <<'EOF'
p='refunds.js'
s=open(p).read()
s=s.replace("""import { db, tx } from '../../core/db.js';""","""import crypto from 'node:crypto';
import { db, tx } from '../../core/db.js';""")
s=s.replace(""" * Without a key the request is keyed by subscriber and the current credit balance, so a double-click
 * on the same screen refunds once. Analyst proposal: the design does not say where the key comes from.""",""" * The client (the finance screen) sends one key per refund form; a retry with that key refunds once.
 * Without a key every call is a new refund, still capped by the credit balance. Analyst proposal: the
 * design does not say where the key comes from.""")
s=s.replace("""    const key = `REFUND:req:${idempotencyKey ?? `${subscriberId}:${amountPaise}:${creditBalance(subscriberId, c)}`}`;
    const done = c.prepare(`SELECT * FROM refund WHERE idempotency_key = ? OR idempotency_key LIKE ? ORDER BY id`).all(key, `${key}:%`);""","""    const key = `REFUND:req:${idempotencyKey ?? crypto.randomUUID()}`;
    const done = c.prepare(`SELECT * FROM refund WHERE substr(idempotency_key, 1, ?) = ? ORDER BY id`).all(key.length + 1, `${key}:`);""")
open(p,'w').write(s)
EOF
grep -n "listSubscriptions\|export function" ../sub/repo.js | head -40; grep -n "^export" ../ord/reads.js
```

<details><summary>Result</summary>

```
10:export function addressesOf(userId, conn = db()) {
14:export function addressById(id, conn = db()) {
18:export function insertAddress(a, conn = db()) {
28:export function updateAddress(id, a, conn = db()) {
34:export function softDeleteAddress(id, at, conn = db()) {
39:export function addressInUse(id, conn = db()) {
48:export function dietOf(userId, conn = db()) {
54:export function replaceDiet(userId, codes, note, at, conn = db()) {
69:export function subscriptionById(id, conn = db()) {
73:export function insertSubscription(s, conn = db()) {
98:export function setSubscriptionStatus(id, status, { cancelReason = null, activatedAt = null } = {}, conn = db()) {
105:export function overlapping(userIds, from, to, conn = db()) {
120:export function subscriptionsOfUser(userId, conn = db()) {
131:export function listSubscriptions({ cookId, month, status } = {}, conn = db()) {
146:export function activeEndedBefore(date, conn = db()) {
150:export function activeSubscriptions(conn = db()) {
157:export function insertMember({ subscriptionId, userId, fromDate }, conn = db()) {
163:export function membersOf(subscriptionId, conn = db()) {
172:export function memberOf(subscriptionId, userId, conn = db()) {
176:export function setMembersStatus(subscriptionId, userIds, status, conn = db()) {
181:export function deleteMember(subscriptionId, userId, conn = db()) {
188:export function insertPurchase(p, conn = db()) {
199:export function purchaseById(id, conn = db()) {
203:export function purchasesOf(subscriptionId, conn = db()) {
207:export function setPurchaseStatus(id, status, conn = db()) {
… (cut; 40 lines in full)
```

</details>

**🤖 Claude:**

Now the reads (my money, ledger, payouts, rider liability) with CSV, then routes and module wiring.

🔧 **Bash** — Write FIN reads; check helper shapes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && cat > reads.js <<'EOF'
// MOD-13 FIN reads and exports (FIN-T-15; FIN design Section 6, 8; Q-29 default: on-screen and CSV,
// no GST or invoices). Amounts stay in paise in JSON; CSV shows rupees with 2 decimals.

import { db } from '../../core/db.js';
import { istToUtc } from '../../core/clock.js';
import * as calendar from '../../core/calendar.js';
import { creditBalance } from './ledger.js';

// ---------------------------------------------------------------------------
// CSV

export const rupees = (paise) => (paise / 100).toFixed(2);
const cell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  // Quote when needed; a leading = + - @ is prefixed so spreadsheet apps do not run it as a formula.
  const safe = /^[=+\-@]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
export function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------------
// GET /me/money (FIN-S02): paid, Dabba credit, credit history, outcome per meal.

const OUTCOME = { MEAL_CHARGE: 'CHARGED', NON_BILLABLE_CREDIT: 'CREDITED', TRIAL_COST: 'TRIAL' };

export function myMoney(userId) {
… (cut; 149 lines in full)
```

<details><summary>Result</summary>

```
117:export function monthBounds(date) {
118-  const d = toUtcMidnight(date);
119-  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
120-  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
121-  return { first: fmt(first), last: fmt(last) };
122-}
123-
124-/** "YYYY-MM" of a date. */
--
51:  if (local) return istToUtc(local[1], local[2]);
52-  const d = new Date(value);
53-  if (Number.isNaN(d.getTime())) throw new RangeError(`Invalid instant: ${value}`);
54-  return d;
55-}
56-
57-function shiftToIst(instant) {
58-  return new Date(parseInstant(instant).getTime() + IST_OFFSET_MS);
59-}
60-
61-/** IST calendar date "YYYY-MM-DD" of an instant (default: now). */
--
133:export function validate(schema, input) {
134-  const problems = [];
135-  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
136-    throw new AppError('VALIDATION', 400, { problems: [{ field: '', issue: 'must be an object' }] });
… (cut; 52 lines in full)
```

</details>

**🤖 Claude:**

`monthBounds` returns `{first,last}`; fixing that and checking `at`/`istToUtc` return types and a validate schema example.

🔧 **Bash** — Fix monthBounds use; check helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && sed -i '' 's/month\.from/month.first/g; s/month\.to)/month.last)/g; s/month\.to,/month.last,/g; s/b\.from/b.first/g; s/b\.to,/b.last,/g' modules/fin/reads.js && grep -n "month\.\|b\.\(first\|last\|to\|from\)" modules/fin/reads.js; sed -n 84,97p core/clock.js; sed -n 142,150p core/calendar.js; grep -n "validate(" -B2 -A6 modules/chg/routes.js | head -30; grep -n "export function fail" -A5 core/errors.js
```

<details><summary>Result</summary>

```
40:  const fromIso = istToUtc(month.first).toISOString();
41:  const toIso = istToUtc(calendar.addDays(month.last, 1)).toISOString();
58:    .all(userId, userId, month.first, month.last)
68:    month: calendar.monthOf(month.first),
138:    args.push(istToUtc(b.first).toISOString(), istToUtc(calendar.addDays(b.last, 1)).toISOString());
export function istToUtc(date, time = '00:00') {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(time);
  if (!d) throw new RangeError(`Invalid date: ${date}`);
  if (!t) throw new RangeError(`Invalid time: ${time}`);
  const local = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], t[3] ? +t[3] : 0);
  const check = new Date(local).toISOString();
  if (check.slice(0, 10) !== date || check.slice(11, 16) !== `${t[1]}:${t[2]}` || (t[3] && +t[3] > 59)) {
    throw new RangeError(`Invalid date or time: ${date} ${time}`);
  }
  return new Date(local - IST_OFFSET_MS);
}

/** Parse "HH:MM" into minutes since midnight; throws on bad input. */
export function at(date, time) {
  toUtcMidnight(date);
  return istToUtc(date, time);
}

/**
… (cut; 62 lines in full)
```

</details>

🔧 **Bash** — See schema format

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && sed -n 9,31p modules/chg/routes.js; sed -n 50,132p core/errors.js | grep -n "type\|case" | head -30
```

<details><summary>Result</summary>

```
const schemas = {
  address: { addressId: { type: 'int', required: true, min: 1 } },
  lateCancel: { confirmCharge: { type: 'bool' } },
  pause: {
    subscriptionId: { type: 'int', required: true, min: 1 },
    userId: { type: 'int', min: 1 },
    fromDate: { type: 'date', required: true },
    toDate: { type: 'date', required: true },
  },
  resume: { fromDate: { type: 'date', required: true } },
  opsList: { date: { type: 'date' }, type: { type: 'string', enum: ['SKIP', 'UNDO_SKIP', 'PAUSE', 'RESUME', 'ADDRESS_CHANGE', 'UNDO_ADDRESS', 'LATE_CANCEL'] }, accepted: { type: 'bool' } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError('NOT_FOUND', 404);
  return id;
}

export function chgRoutes() {
  const r = Router();
  const subscriber = [auth(), guard('SUBSCRIBER')];
3:// A field rule: { type: 'string'|'int'|'number'|'bool'|'date'|'time'|'array'|'object',
26:  switch (rule.type) {
27:    case 'string':
… (cut; 41 lines in full)
```

</details>

🔧 **Bash** — Add FIN routes; check validator options

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && sed -n 50,80p core/errors.js | grep -n "pattern\|maxLength\|max\b\|enum" | head; python3 - <<'EOF'
p='modules/fin/routes.js'
s=open(p).read()
s=s.replace("""// MOD-13 FIN routes (FIN design Section 6). Slot 3: the gateway webhook, payment status for the
// app's "Confirming payment…" screen, and the mock gateway's checkout page (FIN-T-03, FIN-T-04).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { mockGateway } from '../../core/payments/index.js';
import * as payments from './payments.js';
""","""// MOD-13 FIN routes (FIN design Section 6). The gateway webhook, payment status for the app's
// "Confirming payment…" screen and the mock checkout page (FIN-T-03, -04); my money, cook payouts and
// bank (FIN-T-11, -15); finance-only money moves (FIN-T-10, -12, -13, FIN-SEC-05) and exports.
// No route takes an amount the server can work out (FIN-SEC-03): validate() drops unknown fields.

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail, validate } from '../../core/errors.js';
import * as settings from '../../core/settings.js';
import { mockGateway } from '../../core/payments/index.js';
import * as payments from './payments.js';
import * as payouts from './payouts.js';
import * as reads from './reads.js';
import { refundCredit } from './refunds.js';
import { reverse, ACCOUNTS } from './ledger.js';

const schemas = {
  bank: {
… (cut; 109 lines in full)
```

<details><summary>Result</summary>

```
4://   required, nullable, min, max (value or length), enum: [...], pattern: RegExp,
53://   required, nullable, min, max (value or length), enum: [...], pattern: RegExp,
82:      if (rule.pattern && !rule.pattern.test(value)) return bad('wrong format');
119:  if (rule.enum && !rule.enum.includes(value)) return bad(`must be one of ${rule.enum.join(', ')}`);
```

</details>

**🤖 Claude:**

Validator uses `min`/`max` for string length; adjusting.

🔧 **Bash** — Fix validator keys; look at ORD index for listener pattern

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && sed -i '' 's/minLength:/min:/g; s/maxLength:/max:/g' routes.js && grep -n "pattern" routes.js; grep -n "ledger\.post\|post(" ../../../test/harness.js | head -3; ls; cat ../ord/index.js | sed -n 1,40p
```

<details><summary>Result</summary>

```
20:    accountNumber: { type: 'string', required: true, pattern: /^\d{6,18}$/ },
21:    ifsc: { type: 'string', required: true, pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/ },
39:  month: { month: { type: 'string', pattern: /^\d{4}-(0[1-9]|1[0-2])$/ } },
93:  const otp = await http.post('/api/v1/auth/otp', { body: { phone, purpose: 'LOGIN', app: appName } });
96:  const res = await http.post('/api/v1/auth/login', {
index.js
ledger.js
payments.js
payouts.js
reads.js
refunds.js
rewards.js
routes.js
service.js
settle.js
// MOD-06 ORD module object (ORD design Sections 5–7): routes, jobs (lockMeals, mealIntegrityCheck,
// rebuildRanking) and listeners (diet snapshots, cut-off changes, ranking rebuilds).

import { on } from '../../core/bus.js';
import { ordRoutes } from './routes.js';
import jobs from './jobs.js';
import { rebuildRanking } from './rank.js';
import { setRankScore } from './service.js';
import { rankScore } from './rank.js';
import { addDays, today } from '../../core/calendar.js';
… (cut; 46 lines in full)
```

</details>

🔧 **Bash** — Wire FIN module; run tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin" && cat > index.js <<'EOF'
// MOD-13 FIN module object (FIN design Sections 5–7): ledger, payments and the signed webhook
// (slot 3), settlement, payouts, refunds, reversals, rewards and reads (slot 6). Incident money
// (FIN-T-08) comes with MOD-10 in slot 10; reconciliation (FIN-T-14) with MOD-12 in slot 13.

import { on } from '../../core/bus.js';
import { finRoutes } from './routes.js';
import { settleJob, onStatusChanged } from './settle.js';
import { payoutJob } from './payouts.js';

export default {
  code: 'fin',
  routes: finRoutes,
  init: () => {
    // FIN design 5.2: a lunch that turns final after its day's settlement run is settled at once.
    on('meal.statusChanged', onStatusChanged, 'fin.settleLateFinal');
  },
  jobs: [settleJob, payoutJob],
};
EOF
cat > service.js <<'EOF'
// MOD-13 FIN service object for other modules (FIN design 5.1, 5.2, 5.6; FIN-T-09).

import { creditBalance, post, balance, postAdvance, reverse } from './ledger.js';
import { createPayment } from './payments.js';
import { settleMeal } from './settle.js';
import { postReferralReward } from './rewards.js';

export const fin = { createPayment, creditBalance, post, balance, postAdvance, reverse, settleMeal, postReferralReward };
export default fin;
… (cut; 32 lines in full)
```

<details><summary>Result</summary>

```
(Bash completed with no output)
```

</details>

🔧 **Bash** — Run tests showing tail

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && npm test 2>&1 | tail -30
```

<details><summary>Result</summary>

```
✔ dev OTP goes through the replaceable sender (2.042703ms)
✔ uploads: JPEG/PNG only by content, ≤ 5 MB, served only to permitted users (247.807821ms)
✔ a daily job runs once at its time and never twice for the same key (144.177807ms)
✔ catch-up after downtime runs each missed day once, oldest first (1.277858ms)
✔ a job never run before does not replay the past week (0.500496ms)
✔ failed runs are retried up to MAX_ATTEMPTS, then left FAILED (2.056899ms)
✔ weekly, monthly, everyMinutes and workingDaysOnly schedules (0.817643ms)
✔ everyTick jobs run every tick; ctx.once gives per-item idempotency (2.65425ms)
✔ runs interrupted by a crash are marked FAILED and retried (0.43701ms)
✔ paise are integers only (2.150067ms)
✔ 10% of a whole-rupee price is exact (D-09) (0.731838ms)
✔ half-up rounding to the paisa (Q-51) (0.669654ms)
✔ rupee formatting with Indian grouping (0.562751ms)
✔ haversine distance rounded to 0.1 km (Q-01) (0.78424ms)
✔ fake clock replaces now() and can be advanced and restored (4.924042ms)
✔ IST conversions (1.551969ms)
✔ working days are Monday to Friday, holidays not excluded (D-16) (0.299826ms)
✔ workingDays and countWorkingDays include both ends (1.70424ms)
✔ working-day arithmetic and "N working days ago" (0.459977ms)
✔ month bounds (calendar month, Q-41) and week start (0.399069ms)
✔ cut-off: start − 15 min; a request AT the cut-off is late (D-02, D-10) (0.374985ms)
✔ invalid dates are refused (0.307008ms)
ℹ tests 176
ℹ suites 0
ℹ pass 170
… (cut; 30 lines in full)
```

</details>

**🤖 Claude:**

Green. Verifying the meal column names that settlement relies on.

🔧 **Bash** — Check meal columns and billable

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "paise\|settled_at\|trial_id" migrations/005_ord.sql; cat src/modules/chg/billable.js | sed -n 1,40p; grep -n "setSettled" -A4 src/modules/ord/repo.js
```

<details><summary>Result</summary>

```
14:  trial_id            INTEGER REFERENCES trial(id),
21:  cook_price_paise    INTEGER NOT NULL,
22:  commission_paise    INTEGER NOT NULL,
23:  meal_price_paise    INTEGER NOT NULL,
24:  current_cook_price_paise INTEGER NOT NULL,
33:  settled_at          TEXT,
// MOD-05 CHG billable rule (CHG-T-11, CHG design 5.6; CHG-RL-05, FR-15, D-03, D-11, D-14, D-20).
// The single rule MOD-13 uses to decide whether the customer pays for a meal.
//   DELIVERED (on time, late or wrong)  → billable (late/wrong is then refunded in full by MOD-10, D-20)
//   CANCELLED_LATE                       → billable; the cook is paid in full (D-03, D-11)
//   SKIPPED, PAUSED, FAILED, UNFULFILLED, CANCELLED_BY_OPS → not billable
//   Trial meals                          → never billable to the customer (Dabba pays the cook, MOD-04)
// Statuses that are not final yet → null.

const BILLABLE = new Set(['DELIVERED', 'CANCELLED_LATE']);
const NOT_BILLABLE = new Set(['SKIPPED', 'PAUSED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS']);

export function billable(meal) {
  if (BILLABLE.has(meal.status)) return !meal.trial_id;
  if (NOT_BILLABLE.has(meal.status)) return false;
  return null;
}

/**
 * Does the cook who made it earn their price? Yes for DELIVERED and CANCELLED_LATE (trial meals only
… (cut; 41 lines in full)
```

</details>

🔧 **Bash** — Check job ctx and harness exports

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "ctx\b\|ctx =\|date:" src/core/jobs.js | head; grep -n "^export\|factories\|^  [a-z]*(" test/harness.js | head -40
```

<details><summary>Result</summary>

```
6://                                               (use ctx.once(key, fn) per item)
11://   run(ctx) may be async. ctx = { job, runKey, date, scheduledAt, now, once }.
113:    if (keep(today)) out.push({ runKey: `${job.name}:${today} ${hhmm}`, date: today, scheduledAt: istToUtc(today, hhmm) });
168:  const ctx = {
171:    date: occurrence?.date ?? istDate(at),
176:  return job.run(ctx);
4://   import { setupTest, startHttp, factories } from '../harness.js';
11:// subscription; ORD: meal), e.g. factories.define('user', (overrides) => {...}).
46:export const DEFAULT_NOW = '2026-12-14 08:00';
52:export function setupTest({ modules, now = DEFAULT_NOW, dbPath = ':memory:', quiet = true } = {}) {
67:  after(() => {
81:export function lastOtp(phone) {
89:export async function login(http, { phone, role, app, deviceId = 'test-device' }) {
103:export async function startHttp(app = createApp({ webDist: null })) {
108:  after(() => new Promise((resolve) => server.close(resolve)));
138:export function useTestAuth() {
160:export const factories = {
162:  define(name, builder) {
165:  build(name, overrides = {}) {
177:factories.define('user', (o, { seq }) => {
199:factories.define('cook', (o, { seq }) => {
200:  const user = factories.build('user', { ...o, role: 'COOK' });
230:factories.define('address', (o, { seq }) => {
253:factories.define('meal', (o) => {
255:  const subscriberId = o.subscriberId ?? factories.build('user', { role: 'SUBSCRIBER' }).id;
… (cut; 29 lines in full)
```

</details>

🔧 **Bash** — Read harness and CHG test setup pattern

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 46,80p test/harness.js; sed -n 177,330p test/harness.js; sed -n 1,80p src/modules/chg/chg.test.js
```

<details><summary>Result</summary>

```
export const DEFAULT_NOW = '2026-12-14 08:00';

/**
 * Fresh database and fake clock for this test file.
 * opts: { modules, now, dbPath, quiet = true }
 */
export function setupTest({ modules, now = DEFAULT_NOW, dbPath = ':memory:', quiet = true } = {}) {
  const clock = useFakeClock(now);
  // Reset before bootstrap: module init() (IAM) installs the real session resolver and access rules.
  setSessionResolver(null);
  resetAccessRules();
  const { conn } = bootstrap({ dbPath, ...(modules && { modules }) });
  const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dabba-uploads-'));
  setUploadDir(uploadDir);
  sentCodes.clear();
  setOtpSender((phone, code) => sentCodes.set(phone, code));
  const logged = [];
  if (quiet) {
    setErrorLogger((msg, err) => logged.push({ msg, err }));
    setLoggers({ info: () => {}, error: (msg, err) => logged.push({ msg, err }) });
  }
  after(() => {
    closeDb();
    clock.restore();
    fs.rmSync(uploadDir, { recursive: true, force: true });
… (cut; 247 lines in full)
```

</details>

**🤖 Claude:**

Now the FIN tests. Checking the checkout shape and the mock gateway callback for the webhook tests.

🔧 **Bash** — Read checkout, mock gateway, createPayment

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "function handOff" -A25 src/modules/sub/service.js; sed -n 26,60p src/core/payments/mock.js; sed -n 40,76p src/modules/fin/payments.js; grep -n "webhook\|lateRefund\|TC-" src/modules/sub/sub.test.js | head -20
```

<details><summary>Result</summary>

```
238:function handOff(purchaseId, due) {
239-  if (due === 0) {
240-    onPurchasePaid(purchaseId);
241-    return null;
242-  }
243-  return createPayment({ purchaseId, idempotencyKey: `purchase:${purchaseId}` });
244-}
245-
246-export function subscribe(ownerId, { cookId, startDate, addressId, memberIds = [], dietMismatchAck = false }) {
247-  needCook(cookId);
248-  const address = ownAddress(ownerId, addressId);
249-  checkRadius(cookId, address);
250-  const others = [...new Set(memberIds.filter((id) => id !== ownerId))];
251-  for (const userId of others) {
252-    const u = iam.userById(userId);
253-    if (!u || u.role !== 'SUBSCRIBER' || u.status !== 'ACTIVE' || !repo.hasAccepted(ownerId, userId)) {
254-      throw bad('memberIds', `user ${userId} has not accepted an invite from you`);
255-    }
256-  }
257-  checkDiet(cookId, [ownerId, ...others], dietMismatchAck);
258-  const { subscriptionId, purchaseId, due } = tx.immediate((c) =>
259-    createWithHold(c, { ownerId, cookId, startDate, addressId, memberIds: others, dietMismatchAck }),
260-  );
261-  const checkout = handOff(purchaseId, due);
262-  return { subscription: subscriptionDto(repo.subscriptionById(subscriptionId), ownerId), purchase: purchaseDto(repo.purchaseById(purchaseId)), checkout };
… (cut; 118 lines in full)
```

</details>

🔧 **Bash** — See SUB test helpers for webhooks

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 30,64p src/modules/sub/sub.test.js; grep -n "SUB-TC-2[2-9]\|late" src/modules/sub/sub.test.js | head; grep -n "alert\|PAYMENT_FAILED" -r src/modules | head
```

<details><summary>Result</summary>

```
const tokenOf = async (u) => (await login(http, u)).token;
async function subscriber() {
  const u = factories.build('user', { role: 'SUBSCRIBER' });
  const address = factories.build('address', { userId: u.id, ...A });
  return { ...u, addressId: address.id, token: await tokenOf(u) };
}

const sub1 = await subscriber();
const sub2 = await subscriber();
const sub3 = await subscriber();

const JAN = calendar.workingDays('2027-01-05', '2027-01-31');
const countMeals = (where, ...args) => db().prepare(`SELECT COUNT(*) AS n FROM meal WHERE ${where}`).get(...args).n;

/** Send the mock gateway's signed callback for a checkout. */
async function callback(checkout, result = 'SUCCESS', extra = {}) {
  const cb = mockGateway.callback({ orderId: checkout.orderId, result, amountPaise: checkout.amountPaise, ...extra });
  return http.post(api('/payments/webhook/MOCK'), { body: cb.rawBody.toString('utf8'), headers: cb.headers });
}

function subscribe(u, body) {
  return http.post(api('/subscriptions'), { token: u.token, body: { addressId: u.addressId, ...body } });
}

async function invite(owner, member) {
… (cut; 49 lines in full)
```

</details>

🔧 **Bash** — Check login, moveToCook, trial table, renew route

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 86,102p test/harness.js; grep -n "export function moveToCook" -A30 src/modules/ord/capacity.js | head -40; sed -n '/CREATE TABLE trial (/,/);/p' migrations/004_prm.sql; grep -n "renew" src/modules/sub/routes.js
```

<details><summary>Result</summary>

```
 * Sign in through POST /auth/otp + /auth/login. user: { phone, role } (app defaults to the
 * role's app). Returns { token, user, status, body } — token is null if login was refused.
 */
export async function login(http, { phone, role, app, deviceId = 'test-device' }) {
  const ROLE_APP = { SUBSCRIBER: 'CUSTOMER', COOK: 'COOK', RIDER: 'RIDER', OPS: 'OPS', FINANCE: 'OPS' };
  const appName = app ?? ROLE_APP[role];
  sentCodes.delete(phone);
  const otp = await http.post('/api/v1/auth/otp', { body: { phone, purpose: 'LOGIN', app: appName } });
  if (otp.status !== 200) return { token: null, status: otp.status, body: otp.body };
  const code = lastOtp(phone) ?? '000000'; // no code is sent for unknown or deactivated phones
  const res = await http.post('/api/v1/auth/login', {
    body: { challengeId: otp.body.challengeId, code, app: appName, deviceId },
  });
  return { token: res.body?.token ?? null, user: res.body?.user, status: res.status, body: res.body };
}

/** Start the Express app on a random port. Closed automatically after the file's tests. */
139:export function moveToCook(conn, mealId, newCookId, { method = 'AUTO', actorId = null, source = 'BKP', allowAfterCutoff = true } = {}) {
140-  const meal = repo.mealById(mealId, conn);
141-  if (!meal) throw fail('NOT_FOUND', 'Meal not found', { mealId });
142-  if (meal.cook_id === newCookId) throw fail('INVALID_STATE', 'The meal is already with this cook', { mealId });
143-  tryAssign(conn, newCookId, meal.date, { forBackup: true, allowAfterCutoff });
144-  const price = cook.currentPrice(newCookId);
145-  if (!price) throw fail('INVALID_STATE', 'This cook has no price', { cookId: newCookId });
146-  const at = nowIso();
… (cut; 59 lines in full)
```

</details>

🔧 **Bash** — Check purchase DTO, renew, quote period

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "function purchaseDto" -A14 src/modules/sub/service.js; grep -n "export function renew" -A30 src/modules/sub/service.js | head -36; grep -n "export function quote" -A10 src/modules/sub/quote.js | head; grep -n "period" -A8 src/modules/sub/quote.js | head -20
```

<details><summary>Result</summary>

```
352:function purchaseDto(p) {
353-  return {
354-    id: p.id,
355-    kind: p.kind,
356-    memberIds: JSON.parse(p.member_ids_json),
357-    workingDays: p.working_days,
358-    meals: p.meals,
359-    grossPaise: p.gross_paise,
360-    creditAppliedPaise: p.credit_applied_paise,
361-    duePaise: p.due_paise,
362-    holdExpiresAt: p.hold_expires_at,
363-    status: p.status,
364-    createdAt: p.created_at,
365-  };
366-}
414:export function renew(ownerId, id, { startDate } = {}) {
415-  const s = ownSubscription(ownerId, id);
416-  if (!canRenew(s, ownerId)) throw fail('INVALID_STATE', `Renewal opens on day ${settings.get('sub.renewOfferFromDay')} of an active subscription's month`);
417-  const next = calendar.nextMonthBounds(s.start_date);
418-  const start = startDate && startDate >= next.first && startDate <= next.last ? startDate : next.first;
419-  needCook(s.cook_id);
420-  const others = repo.membersOf(id).filter((m) => m.status === 'ACTIVE' && m.user_id !== ownerId).map((m) => m.user_id);
421-  checkDiet(s.cook_id, [ownerId, ...others], Boolean(s.diet_mismatch_ack));
422-  const { subscriptionId, purchaseId, due } = tx.immediate((c) =>
423-    createWithHold(c, {
… (cut; 76 lines in full)
```

</details>

**🤖 Claude:**

Writing `fin.test.js`.

🔧 **Write** `server/src/modules/fin/fin.test.js` (561 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/fin/fin.test.js (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Run FIN tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "export function priceSplit\|export.*insertPrice" src/modules/cook/*.js; grep -n "text\b\|headers" test/harness.js | sed -n 1,10p; node --test src/modules/fin/fin.test.js 2>&1 | grep -E "^not ok|^# |✖|Error|expected|actual" | head -60
```

<details><summary>Result</summary>

```
src/modules/cook/repo.js:170:export function insertPrice({ cookId, pricePaise, at, by }, conn = db()) {
src/modules/cook/service.js:103:export function priceSplit(cookPricePaise) {
110:  async function request(method, url, { body, token, headers = {}, form } = {}) {
111:    const h = { ...headers };
119:    const res = await fetch(baseUrl + url, { method, headers: h, body: payload });
120:    const type = res.headers.get('content-type') ?? '';
122:    return { status: res.status, headers: res.headers, body: data };
✖ FIN-TC-09 Correction by reversal (5.20821ms)
✖ FIN-TC-10 Backup cook paid own price; Dabba absorbs difference (3.021169ms)
✖ FIN-TC-19 Deduction waits for the dispute window (9.249701ms)
✖ FIN-TC-21 Credit used first on next purchase (166.430347ms)
✖ FIN-TC-22 Finance refunds credit to payment method (30.363357ms)
✖ FIN-TC-26 Price change does not re-price paid meals (1.118605ms)
✖ FIN-TC-30 Payout marked paid with reference (3.955684ms)
✖ FIN-TC-31 CSV exports (3.729147ms)
✖ FIN-TC-35 Bank details shown masked (7.399211ms)
✖ FIN-TC-36 Only finance moves money by hand (6.186846ms)
✖ FIN-TC-37 Hand actions record who (0.278509ms)
✖ failing tests:
✖ FIN-TC-09 Correction by reversal (5.20821ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
    actual: 401,
    expected: 201,
✖ FIN-TC-10 Backup cook paid own price; Dabba absorbs difference (3.021169ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
… (cut; 58 lines in full)
```

</details>

**🤖 Claude:**

Fixes: sessions expire after clock jumps (log in at use time), null-prototype rows in `deepEqual`, cooks built at a later clock, and `creditBalance` returning `-0`.

🔧 **Bash** — Show creditBalance

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "export function creditBalance" -A6 src/modules/fin/ledger.js
```

<details><summary>Result</summary>

```
62:export function creditBalance(subscriberId, conn = db()) {
63-  return -balance('SUB_CREDIT', subscriberId, {}, conn);
64-}
65-
66-export function txnById(id, conn = db()) {
67-  const t = conn.prepare('SELECT * FROM ledger_txn WHERE id = ?').get(id);
68-  if (!t) return null;
```

</details>

🔧 **Bash** — Apply test fixes and rerun

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -i '' "63s/.*/  return 0 - balance('SUB_CREDIT', subscriberId, {}, conn);/" src/modules/fin/ledger.js && python3 - <<'EOF'
p='src/modules/fin/fin.test.js'
s=open(p).read()
s=s.replace("""const tok = {};
tok.fin1 = await tokenOf(fin1);
tok.ops1 = await tokenOf(ops1);
tok.cook1 = await tokenOf(cook1);
tok.cookB = await tokenOf(cookB);
""","""/** Fresh tokens at the time of use: sessions expire after 12 h and the clock jumps between cases. */
const tok = {
  get fin1() { return tokenOf(fin1); },
  get ops1() { return tokenOf(ops1); },
  get cook1() { return tokenOf(cook1); },
  get cookB() { return tokenOf(cookB); },
};
""")
s=s.replace("token: tok.","token: await tok.")
s=s.replace("for (const token of [tok.ops1, tok.cook1, sub1.token]) {","for (const token of [await tok.ops1, await tok.cook1, sub1.token]) {")
s=s.replace("assert.deepEqual(linesOf(txn.id).find((l) => l.account === 'COOK_PAYABLE'), {","assert.deepEqual({ ...linesOf(txn.id).find((l) => l.account === 'COOK_PAYABLE') }, {")
s=s.replace("""test('FIN-TC-19 Deduction waits for the dispute window', () => {
  // The window itself is MOD-10's; FIN counts a deduction in the week it is posted (at closure).
  const c""","""test('FIN-TC-19 Deduction waits for the dispute window', () => {
  // The window itself is MOD-10's; FIN counts a deduction in the week it is posted (at closure).
  at(SUN.slice(0, 10), '12:00');
  const c""")
s=s.replace("""test('FIN-TC-18 Negative week pays 0 and carries forward', () => {
  const c""","""test('FIN-TC-18 Negative week pays 0 and carries forward', () => {
  at(SUN.slice(0, 10), '12:00');
  const c""")
s=s.replace("""  const c = factories.build('cook', { ...K, priceRupees: 100, mealsPerDay: 20 });
… (cut; 37 lines in full)
```

<details><summary>Result</summary>

```
85:  get fin1() { return tokenOf(fin1); },
198:  const r = await http.post(api('/fin/reversals'), { token: await tok.fin1, body: { txnId: T, reason: 'Posted to the wrong person' } });
209:  const again = await http.post(api('/fin/reversals'), { token: await tok.fin1, body: { txnId: T, reason: 'again' } });
✖ FIN-TC-30 Payout marked paid with reference (7.974077ms)
✖ FIN-TC-31 CSV exports (22.140243ms)
✖ failing tests:
✖ FIN-TC-30 Payout marked paid with reference (7.974077ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected
    actual: -0,
    expected: 0,
✖ FIN-TC-31 CSV exports (22.140243ms)
  AssertionError [ERR_ASSERTION]: The "string" argument must be of type string. Received type undefined (undefined)
    actual: undefined,
    expected: /^text\/csv/,
[This command modified 1 file you've previously read: src/modules/fin/fin.test.js. Call Read before editing.]
```

</details>

🔧 **Bash** — Check harness response parsing

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 118,123p test/harness.js
```

<details><summary>Result</summary>

```
    }
    const res = await fetch(baseUrl + url, { method, headers: h, body: payload });
    const type = res.headers.get('content-type') ?? '';
    const data = type.includes('application/json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, body: data };
  }
```

</details>

🔧 **Bash** — Fix CSV/headers assertions, rerun

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/fin/fin.test.js'
s=open(p).read()
s=s.replace("csv.headers['content-type']","csv.headers.get('content-type')").replace("pcsv.headers['content-type']","pcsv.headers.get('content-type')")
s=s.replace("csv.text.trim()","csv.body.toString('utf8').trim()").replace("pcsv.text.trim()","pcsv.body.toString('utf8').trim()")
s=s.replace("-balance('COOK_PAYABLE', cookW.id)","(0 - balance('COOK_PAYABLE', cookW.id))")
s=s.replace("assert.equal(-balance('COOK_PAYABLE', c.id), -15000);","assert.equal(balance('COOK_PAYABLE', c.id), 15000);")
open(p,'w').write(s)
EOF
node --test src/modules/fin/fin.test.js 2>&1 | grep -E "^✖|Error|actual|expected|^ℹ (pass|fail|todo)" | head -20
```

<details><summary>Result</summary>

```
ℹ pass 34
ℹ fail 0
ℹ todo 5
```

</details>

**🤖 Claude:**

FIN tests pass (34, 5 todo for slots 10/13). Tidying one weak assertion in TC-09, then finishing the CHG money checks that were waiting for settlement.

🔧 **Bash** — Fix TC-09; find CHG money checks

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/fin/fin.test.js'
s=open(p).read()
s=s.replace("""  assert.equal(balance('EXP_REFERRAL', null) - balance('EXP_REFERRAL', null), 0);""","""  for (const l of before) {
    const net = db().prepare('SELECT SUM(amount_paise) AS n FROM ledger_line WHERE txn_id IN (?, ?) AND account = ?').get(T, rev.id, l.account).n;
    assert.equal(net, 0); // balances net to zero
  }""")
open(p,'w').write(s)
EOF
grep -n "CHG-TC-11\|CHG-TC-19\|FIN\|settle" src/modules/chg/chg.test.js | head; grep -n "CHG-TC-11\|CHG-TC-19" ../modules/MOD-05-subscription-changes/test-cases.md
```

<details><summary>Result</summary>

```
153:test('CHG-TC-11 Late-cancelled meal not delivered, cook paid', async () => {
154:  // Counts as committed for the cook (D-11). Rider run (MOD-08) and settlement (MOD-13) are checked
239:test('CHG-TC-19 Paused meals are credited, end date unchanged', async () => {
240:  // The credit itself (4 × 11000 = 44000 paise) is posted by MOD-13 settlement (FIN tests).
47:| CHG-TC-11 | Late-cancelled meal not delivered, cook paid | D-11 | API | P2 | After CHG-TC-05 | Read rider run for Mon; settle Mon | Meal not on the run; counts as committed for the cook; cook earning 10000 paise at settlement |
55:| CHG-TC-19 | Paused meals are credited, end date unchanged | Until Q-09, Q-13 | API | P3 | After CHG-TC-06 | Read subscription and credit balance | End date same; credit +4 × 11000 = 44000 paise (posted by MOD-13) |
```

</details>

🔧 **Bash** — Read CHG TC-11 and TC-19

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 150,165p src/modules/chg/chg.test.js; sed -n 236,255p src/modules/chg/chg.test.js
```

<details><summary>Result</summary>

```
// ---------------------------------------------------------------------------
// 3.2 Rules, decisions and edge cases

test('CHG-TC-11 Late-cancelled meal not delivered, cook paid', async () => {
  // Counts as committed for the cook (D-11). Rider run (MOD-08) and settlement (MOD-13) are checked
  // in their own modules' tests.
  const m = mealOf(s.s4.id, MON);
  assert.equal(m.status, 'CANCELLED_LATE');
  const n = db().prepare(`SELECT COUNT(*) AS n FROM meal WHERE cook_id = ? AND date = ? AND status = 'CANCELLED_LATE'`).get(cook1.id, MON).n;
  assert.ok(ord.committed(cook1.id, MON) >= n && n === 1);
});

test('CHG-TC-12 Server time decides, not the phone', async () => {
  at(MON, '08:46');
  const u = await subscriber();
  const r = await http.post(api(`/meals/${mealOf(u.id, TUE).id}/skip`), { token: u.token, body: {} });
  assert.match(r.body.error.details.problems[0].issue, /21/);
});

test('CHG-TC-19 Paused meals are credited, end date unchanged', async () => {
  // The credit itself (4 × 11000 = 44000 paise) is posted by MOD-13 settlement (FIN tests).
  const sub = db().prepare('SELECT end_date FROM subscription WHERE id = ?').get(s.s5.subscriptionId);
  assert.equal(sub.end_date, '2027-01-31');
  assert.equal(ord.meals({ subscriptionId: s.s5.subscriptionId }).at(-1).date, '2027-01-29');
});
… (cut; 36 lines in full)
```

</details>

🔧 **Bash** — Complete CHG money checks; run all tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/chg/chg.test.js'
s=open(p).read()
s=s.replace("""import { billable } from './billable.js';""","""import { billable } from './billable.js';
import { settleMeal } from '../fin/settle.js';
import { creditBalance } from '../fin/ledger.js';""")
s=s.replace("""  // Counts as committed for the cook (D-11). Rider run (MOD-08) and settlement (MOD-13) are checked
  // in their own modules' tests.
  const m = mealOf(s.s4.id, MON);
  assert.equal(m.status, 'CANCELLED_LATE');
  const n = db().prepare(`SELECT COUNT(*) AS n FROM meal WHERE cook_id = ? AND date = ? AND status = 'CANCELLED_LATE'`).get(cook1.id, MON).n;
  assert.ok(ord.committed(cook1.id, MON) >= n && n === 1);""","""  // Counts as committed for the cook (D-11); the rider run (MOD-08) is checked with DLV (CHG-TC-26).
  const m = mealOf(s.s4.id, MON);
  assert.equal(m.status, 'CANCELLED_LATE');
  const n = db().prepare(`SELECT COUNT(*) AS n FROM meal WHERE cook_id = ? AND date = ? AND status = 'CANCELLED_LATE'`).get(cook1.id, MON).n;
  assert.ok(ord.committed(cook1.id, MON) >= n && n === 1);
  // Settle Mon: the cook earns 10000 paise.
  assert.equal(settleMeal(m.id), 'MEAL_CHARGE');
  const earning = db()
    .prepare(`SELECT l.amount_paise FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id WHERE t.source_type = 'MEAL' AND t.source_id = ? AND l.account = 'COOK_PAYABLE'`)
    .get(m.id);
  assert.equal(earning.amount_paise, -10000);""")
s=s.replace("""  // The credit itself (4 × 11000 = 44000 paise) is posted by MOD-13 settlement (FIN tests).
  const sub = db().prepare('SELECT end_date FROM subscription WHERE id = ?').get(s.s5.subscriptionId);
  assert.equal(sub.end_date, '2027-01-31');
  assert.equal(ord.meals({ subscriptionId: s.s5.subscriptionId }).at(-1).date, '2027-01-29');""","""  const sub = db().prepare('SELECT end_date FROM subscription WHERE id = ?').get(s.s5.subscriptionId);
  assert.equal(sub.end_date, '2027-01-31');
  assert.equal(ord.meals({ subscriptionId: s.s5.subscriptionId }).at(-1).date, '2027-01-29');
  // MOD-13 settlement credits each paused lunch: +4 × 11000 = 44000 paise.
  const before = creditBalance(s.s5.id);
… (cut; 37 lines in full)
```

<details><summary>Result</summary>

```
ℹ tests 215
ℹ pass 204
ℹ fail 0
ℹ skipped 3
ℹ todo 8
```

</details>

**🤖 Claude:**

All green: 215 tests, 204 pass, 0 fail. Now the screens (FIN-T-16). Looking at the web patterns first.

🔧 **Bash** — List web files and routes

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && ls -R shared customer cook ops | head -60; cat ops/routes.jsx; cat customer/routes.jsx | head -60
```

🔧 **Bash** — Read cook routes, payment page and shared helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat cook/routes.jsx; cat customer/sub/PaymentPage.jsx | head -60; ls shared/*; cat shared/format.js 2>/dev/null | head -40
```

<details><summary>Result</summary>

```
cook:
CapacityPage.jsx
MapPin.jsx
MenuPage.jsx
PricePage.jsx
ProfilePage.jsx
SetupChecklist.jsx
days
routes.jsx
useCookProfile.js
week.js

cook/days:
TodayPage.jsx
UpcomingPage.jsx

customer:
meals
routes.jsx
sub

customer/meals:
DaySheet.jsx
PauseForm.jsx

… (cut; 157 lines in full)
```

</details>

<details><summary>Result</summary>

```
// /cook route area. Each module adds its screens here in its build slot.
// MOD-02 COOK: COOK-S01 checklist (home), S02 profile, S03 menu, S04 capacity, S05 price.
// MOD-06 ORD: ORD-S01 today (and any day), S02 coming days.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { SetupChecklist } from './SetupChecklist.jsx';
import { ProfilePage } from './ProfilePage.jsx';
import { MenuPage } from './MenuPage.jsx';
import { CapacityPage } from './CapacityPage.jsx';
import { PricePage } from './PricePage.jsx';
import { TodayPage } from './days/TodayPage.jsx';
import { UpcomingPage } from './days/UpcomingPage.jsx';

const NAV = [
  { to: '/cook/today', label: 'Today' }, // ORD-S01
  { to: '/cook/days', label: 'Coming days' }, // ORD-S02
  { to: '/cook/menu', label: 'Menu' },
  { to: '/cook/capacity', label: 'Meals a day' },
  { to: '/cook/price', label: 'Price' },
  { to: '/cook/profile', label: 'Kitchen' },
];

export const cookRoutes = (
  <Route
… (cut; 136 lines in full)
```

</details>

🔧 **Bash** — Read api client, layout, example ops screen

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat shared/api.js | head -70; grep -n "nav\|role" shared/AreaLayout.jsx | head; sed -n 1,80p ops/subscriptions/SubscriptionsList.jsx
```

<details><summary>Result</summary>

```
// API client: JSON over /api/v1 with the Bearer session token (DESIGN.md Section 4).
// Errors come back as ApiError with the server's { code, message, details }.

const BASE = '/api/v1';
const TOKEN_KEY = 'dabba.sessionToken';

export class ApiError extends Error {
  constructor(status, { code = 'INTERNAL', message = 'Something went wrong', details = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let onUnauthenticated = () => {};

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
};

/** Called on any 401, so the auth context can drop the session. */
export function setUnauthenticatedHandler(fn) {
… (cut; 146 lines in full)
```

</details>

**🤖 Claude:**

Adding a CSV download helper (needs the Bearer token) and one small read for the refunds screen, since FIN-S07 shows the subscriber's credit and no listed endpoint returns it.

🔧 **Bash** — Add CSV helper and credit read endpoint

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && python3 - <<'EOF'
p='web/src/shared/api.js'
s=open(p).read()
s=s.replace("""export const api = {""","""/** Download a CSV export (FIN Q-29 default) with the session token, saved under `filename`. */
export async function downloadCsv(path, query, filename) {
  const url = new URL(BASE + path, window.location.origin);
  for (const [k, v] of Object.entries({ ...query, format: 'csv' })) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  const token = tokenStore.get();
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    if (res.status === 401) onUnauthenticated();
    const data = (res.headers.get('content-type') ?? '').includes('application/json') ? await res.json() : null;
    throw new ApiError(res.status, data?.error);
  }
  const href = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export const api = {""")
open(p,'w').write(s)

p='server/src/modules/fin/routes.js'
s=open(p).read()
s=s.replace("""  r.get('/fin/rider-liability',""","""  // Derived from FIN-S07 (the refunds screen shows the subscriber's credit before refunding).
  r.get('/fin/subscribers/:id/credit', ...finance, (req, res) => res.json(reads.subscriberCredit(idParam(req))));
  r.get('/fin/rider-liability',""")
… (cut; 53 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write customer money and cook payouts screens

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat > customer/money/MoneyPage.jsx <<'EOF'
// FIN-S02 My money (FIN-T-16, FIN design 8): paid this month, Dabba credit, credit history and the
// outcome of each lunch. All amounts come from the server (SEC-B10).
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatDate, formatDateTime, formatRupees } from '../../shared/format.js';

const HISTORY = {
  ADVANCE: 'Used on a purchase',
  NON_BILLABLE_CREDIT: 'Lunch not charged',
  COMPENSATION: 'Compensation',
  REFERRAL_REWARD: 'Referral reward',
  REFUND: 'Refunded to your payment method',
  REVERSAL: 'Correction',
};
const OUTCOME = { CHARGED: 'Charged', CREDITED: 'Credited to Dabba credit', TRIAL: 'Free trial', NOT_SETTLED: 'Not settled yet' };

export function MoneyPage() {
  const [m, setM] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => void api.get('/me/money').then(setM, (e) => setError(e.message)), []);
  if (error) return <p className="error">{error}</p>;
  if (!m) return <p className="muted">Loading…</p>;
  return (
    <section className="stack">
      <h1>My money</h1>
      <div className="cards">
        <div className="card"><div className="small muted">Paid this month</div><strong>{formatRupees(m.paidThisMonthPaise)}</strong></div>
        <div className="card"><div className="small muted">Dabba credit</div><strong>{formatRupees(m.creditPaise)}</strong>
          <div className="small muted">Used first on your next purchase. Ask us to refund it to your payment method.</div></div>
… (cut; 169 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Write finance screens, wire routes, build web

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && sed -i '' 's/No bank account yet. Payouts wait until you add one./No bank account yet. Add one so Dabba can pay you./' cook/payouts/PayoutsPage.jsx && cat > ops/finance/FinancePages.jsx <<'EOF'
// FIN-S04 Ledger, FIN-S05 Payouts, FIN-S07 Refunds (FIN-T-16; FIN design 8; Q-29 default: on-screen
// and CSV). FINANCE only; the server guard() is the control (FIN-SEC-05). FIN-S06 Month end comes
// with reconciliation (FIN-T-14, slot 13).
import { useCallback, useEffect, useState } from 'react';
import { api, downloadCsv } from '../../shared/api.js';
import { formatDate, formatDateTime, formatRupees } from '../../shared/format.js';

const ACCOUNTS = ['CASH', 'SUB_ADVANCE', 'SUB_CREDIT', 'COOK_PAYABLE', 'REV_COMMISSION', 'BACKUP_DIFF', 'EXP_COMPENSATION', 'EXP_TRIAL', 'EXP_REFERRAL', 'EXP_FAILED_MEAL', 'REC_FAULT'];
const TYPES = ['ADVANCE', 'MEAL_CHARGE', 'NON_BILLABLE_CREDIT', 'COOK_EARNING_UNBILLED', 'TRIAL_COST', 'COMPENSATION', 'FAULT_DEDUCTION', 'REFERRAL_REWARD', 'PAYOUT', 'REFUND', 'REVERSAL'];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''));

function useList(path, query) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const key = JSON.stringify(query);
  const load = useCallback(async () => {
    try {
      setItems((await api.get(path, { query: clean(JSON.parse(key)) })).items);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [path, key]);
  useEffect(() => void load(), [load]);
  return { items, error, load, setError };
}

export function LedgerPage() {
  const [f, setF] = useState({ from: '', to: '', type: '', account: '', party: '' });
… (cut; 229 lines in full)
```

<details><summary>Result</summary>

```
precache  7 entries (519.92 KiB)
files generated
  dist/sw.js
  dist/workbox-2fbc6a65.js
```

</details>

**🤖 Claude:**

Web build passes. Adding a check for the new credit read to TC-22, then running everything.

🔧 **Bash** — Run all tests; migrate and seed scratch DB

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/fin/fin.test.js'
s=open(p).read()
s=s.replace("""  assert.equal(db().prepare('SELECT status FROM payment WHERE purchase_id = ?').get(u.purchaseId).status, 'PARTIALLY_REFUNDED');""","""  assert.equal(db().prepare('SELECT status FROM payment WHERE purchase_id = ?').get(u.purchaseId).status, 'PARTIALLY_REFUNDED');
  const view = await http.get(api(`/fin/subscribers/${u.id}/credit`), { token: await tok.fin1 }); // FIN-S07
  assert.equal(view.body.creditPaise, 0);
  assert.equal(view.body.refunds.length, 1);""")
open(p,'w').write(s)
EOF
npm test 2>&1 | grep -E "^✖|^ℹ (tests|pass|fail|todo|skipped)"; S=/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite; rm -f $S; DABBA_DB=$S npm run migrate 2>&1 | tail -2; DABBA_DB=$S npm run seed:reset 2>&1 | tail -4
```

<details><summary>Result</summary>

```
ℹ tests 215
ℹ pass 204
ℹ fail 0
ℹ skipped 3
ℹ todo 8
migrated 013_fin.sql
8 migration(s) applied
seed settings: 18 default(s) written
seed iam: 17 user(s) added (ops login: +919800000001)
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
seed sub: 10 subscriber profile(s) checked, 6 subscription(s) created
```

</details>

**🤖 Claude:**

All green and the scratch DB migrates and seeds. Ticking FIN tasks and updating the tracker.

🔧 **Bash** — Check task list and tracker lines

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && grep -n "FIN-T-" MOD-13-payments-payouts-reconciliation/tasks.md | head -20; grep -n "Slots 0\|^| 6\|^| \*\*\|Total\|total\|slot 5\|Slot 5" TASKS.md | head -20
```

<details><summary>Result</summary>

```
18:**Built in another slot:** FIN-T-01 (slot 3, with SUB), FIN-T-02 (slot 3, with SUB), FIN-T-03 (slot 3, with SUB), FIN-T-04 (slot 3, with SUB), FIN-T-08 (slot 10, with CMP), FIN-T-14 (slot 13, with OPS), FIN-T-17 (slot 13, with OPS).
22:- [x] **FIN-T-01** *(build in slot 3 with SUB)* Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot): `payment`, `payment_event`, `refund`, `ledger_txn`, `ledger_line`, `payout`, `cook_bank`, `rider_liability`; insert-only triggers on ledger and `payment_event` — needs SUB-T-01
23:- [x] **FIN-T-02** *(build in slot 3 with SUB)* Ledger core: `post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy })` refuses unless Σ lines = 0; same key returns the first txn; `balance(account, partyId)`; `creditBalance(subscriberId)` — needs FIN-T-01, CORE-T-08
24:- [x] **FIN-T-03** *(build in slot 3 with SUB)* `PaymentGateway` interface (`createOrder`, `verifyWebhook`, `refund`) and `MockGateway` with a Pay / Fail page sending HMAC-signed callbacks; setting `fin.gateway = "MOCK"` — needs CORE-T-01
25:- [x] **FIN-T-04** *(build in slot 3 with SUB)* `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (amount recomputed from the purchase); `POST /payments/webhook/:gateway`: store every event, bad signature → 400 ignored, duplicate event → 200 no-op; success → one transaction: payment `SUCCEEDED`, `ADVANCE` txn, `sub.onPurchasePaid`; failure → `sub.onPurchaseFailed`, publish `subscription.paymentFailed`; `GET /payments/:id` — needs FIN-T-02, FIN-T-03
26:- [ ] **FIN-T-05** Late success after the hold expired: re-hold each meal through `ord.holdMeal`; if all fit, activate; else full gateway refund and notify the subscriber — needs FIN-T-04, SUB-T-10
27:- [ ] **FIN-T-06** Settlement: job `settleDay` (`fin.dailySettlementTime = 18:00`) and a `meal.statusChanged` listener for late finals; post `MEAL_CHARGE` (with `BACKUP_DIFF`), `NON_BILLABLE_CREDIT` or `TRIAL_COST` by `chg.billable`; key `<TYPE>:meal:<id>`; set `settled_at` — needs FIN-T-02, CHG-T-11
28:- [ ] **FIN-T-07** Settings `fin.commissionPercent`, `fin.nonBillableMode = CREDIT`, `fin.dailySettlementTime`, `fin.payoutDay = MON`, `fin.payoutTime = 10:00`, `fin.gateway` — needs CORE-T-04
29:- [ ] **FIN-T-08** *(build in slot 10 with CMP)* Incident money: on `incident.decided` → `COMPENSATION` (billed meal), `COOK_EARNING_UNBILLED` (`FAILED` not cook fault), `rider_liability` (rider fault); on incident `CLOSED` with cook fault → `FAULT_DEDUCTION`; on `incident.faultChanged` → `REVERSAL` + new postings; compensation never reversed; deduction held while disputed — needs FIN-T-02, CMP-T-09
30:- [ ] **FIN-T-09** `fin.postReferralReward(referralId, toUserId, amount)` → `REFERRAL_REWARD` txn — needs FIN-T-02
31:- [ ] **FIN-T-10** Job `weeklyPayout` (Monday 10:00): per cook `carriedIn`, `earnings`, `deductions`, `net = max(0, …)`; `SKIPPED_ZERO` carries a negative balance; `POST /fin/payouts/:id/paid { reference }` → `PAYOUT` txn; pu
… (cut; 26 lines in full)
```

</details>

**🤖 Claude:**

FIN-T-16 includes the month-end screen (S06), which needs reconciliation from slot 13, so I'll leave T-16 unticked and note it.

🔧 **Bash** — Check AC checklist and notes section

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n 40,60p MOD-13-payments-payouts-reconciliation/tasks.md; grep -c "\- \[x\] \*\*CHG-AC" MOD-05-subscription-changes/tasks.md; sed -n 90,104p TASKS.md
```

<details><summary>Result</summary>

```
## 3. Acceptance Tests

One test per row, in `server/src/modules/fin/fin.test.js` unless the task says otherwise.

- [ ] **FIN-AC-01** Signed success webhook → `ADVANCE` + subscription `ACTIVE`; failure → neither (FIN-T-04)
- [ ] **FIN-AC-02** Delivered ₹100 meal → charge 11000; cook 10000, commission 1000 (FIN-T-06)
- [ ] **FIN-AC-03** Skipped, paused, failed, unfulfilled → no charge; `NON_BILLABLE_CREDIT` 11000 each (FIN-T-06)
- [ ] **FIN-AC-04** `CANCELLED_LATE` → `MEAL_CHARGE`, cook earns 10000 (FIN-T-06)
- [ ] **FIN-AC-05** Week of 5 meals and one 10000 deduction → net 40000; breakdown lists both (FIN-T-10, T-11)
- [ ] **FIN-AC-06** Seeded month (deliveries, skips, late cancel, backup at ₹120, cook-fault late incident, rider-fault failed meal, trial, referral, payout, refund) → R-0 to R-8 pass to the paisa (FIN-T-14)
- [ ] **FIN-AC-07** `UPDATE ledger_line` → error; reversal is a new txn with `reversal_of` (FIN-T-01, T-13)
- [ ] **Extra** Same webhook twice → one `ADVANCE` (FIN-T-04)
- [ ] **Extra** Late webhook after hold expired and cook full → full refund (FIN-T-05)
- [ ] **Extra** Backup at ₹120 for a ₹100 meal → `BACKUP_DIFF` +2000, lines sum 0 (FIN-T-06)

## 4. Done When

- [ ] All FIN-AC tests pass; FIN-AC-06 balances every check to the paisa.
- [ ] No ledger row can be updated or deleted.
- [ ] No amount is ever taken from the app.
0
- Pause: days without a meal (before a member's start) are listed in `notPaused` with reason `NO_MEAL`. Resume also returns `late[]` for days whose cut-off passed.
- CHG-TC-11 (rider run, settlement), CHG-TC-19 (credit) and CHG-TC-26/27 are finished in the DLV, FIN and ORD test files.

**Build notes (slot 5, ORD):**
… (cut; 36 lines in full)
```

</details>

🔧 **Bash** — Tick FIN tasks and update tracker

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
import re
p='MOD-13-payments-payouts-reconciliation/tasks.md'
s=open(p).read()
for t in ['05','06','07','09','10','11','12','13','15']:
    s=s.replace(f"- [ ] **FIN-T-{t}**",f"- [x] **FIN-T-{t}**")
for a in ['FIN-AC-01','FIN-AC-02','FIN-AC-03','FIN-AC-04','FIN-AC-05','FIN-AC-07']:
    s=s.replace(f"- [ ] **{a}**",f"- [x] **{a}**")
s=s.replace("- [ ] **Extra** Same webhook","- [x] **Extra** Same webhook").replace("- [ ] **Extra** Late webhook","- [x] **Extra** Late webhook").replace("- [ ] **Extra** Backup at","- [x] **Extra** Backup at")
s=s.replace("- [ ] No ledger row can be updated or deleted.","- [x] No ledger row can be updated or deleted.").replace("- [ ] No amount is ever taken from the app.","- [x] No amount is ever taken from the app.")
open(p,'w').write(s)
p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slots 0–5 done (IAM-T-19 waits for slot 8); slot 6 next |","| Status | Slots 0–6 done (IAM-T-19 waits for slot 8; FIN-T-16's month-end screen waits for slot 13); slot 7 next |")
s=s.replace("| 17 | 10 | 4 / 17 |","| 17 | 10 | 13 / 17 |")
s=s.replace("| **108 / 215** |","| **117 / 215** |")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 6, FIN):**

- Settlement runs at `fin.dailySettlementTime` for every final, unsettled meal dated up to that day (catches up missed days); a meal turning final after that time is settled by the `meal.statusChanged` listener. Cancelled meals (`CANCELLED_BY_OPS`, `CANCELLED_LATE`) settle with their day, not at once. The payer's party is the subscription owner (one payer, Q-04).
- Payouts: deductions and earnings count in the week they are posted (`created_at`), so a deduction posted after Monday's run falls into next week (FIN-TC-19). A week's net subtracts payouts still `PENDING`, so an unpaid week is not paid twice.
- Refunds take an optional `idempotencyKey` from the screen (one per form); without it each call is a new refund, still capped by the credit. `GET /fin/subscribers/:id/credit` is added for FIN-S07 (derived from the screen's contents).
- `ledger_txn.note` holds the reason of a reversal and the reference of a payout (FIN-TC-37); the design's data model has no column for them.
- FIN-T-16 is built except FIN-S06 month end (needs FIN-T-14, slot 13). FIN-TC-07, 20, 27 wait for reconciliation (slot 13); FIN-TC-11, 12 for MOD-10 incidents (slot 10). FIN-TC-24 tests the posting only; the referral flow is PRM (slot 11).
- CHG-TC-11 and TC-19 now also check the settlement amounts.

## 3. Stubs to Remove""")
open(p,'w').write(s)
EOF
grep -n "| 6 \|Status \|Total" TASKS.md | head -4
```

<details><summary>Result</summary>

```
7:| Status | Slots 0–6 done (IAM-T-19 waits for slot 8; FIN-T-16's month-end screen waits for slot 13); slot 7 next |
21:| 6 | MOD-13 FIN | [tasks](MOD-13-payments-payouts-reconciliation/tasks.md) | 17 | 10 | 13 / 17 |
24:| 9 | MOD-09 BOX | [tasks](MOD-09-steel-box-tracking/tasks.md) | 11 | 6 | 0 / 11 |
29:| | **Total** | | **215** | **110** | **117 / 215** |
```

</details>

**🤖 Claude:**

Slot 6 is done. On to slot 7, MOD-07 BKP (backup cooks). Reading its documents.

🔧 **Bash** — List BKP documents and PLAN slot 7

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && ls MOD-07*; wc -l MOD-07*/*; grep -n "slot 7\|Slot 7\|^| 7" PLAN.md | head
```

<details><summary>Result</summary>

```
design.md
plan.md
spec.md
tasks.md
test-cases.md
     183 MOD-07-cook-unavailability-backup/design.md
      86 MOD-07-cook-unavailability-backup/plan.md
     149 MOD-07-cook-unavailability-backup/spec.md
      53 MOD-07-cook-unavailability-backup/tasks.md
      90 MOD-07-cook-unavailability-backup/test-cases.md
     561 total
55:| 7 | MOD-07 BKP | BKP-T-01 – T-14 | — | [plan](MOD-07-cook-unavailability-backup/plan.md) |
```

</details>

🔧 **Read** `modules/MOD-07-cook-unavailability-backup/design.md`

<details><summary>Result</summary>

```
1	# MOD-07 BKP — Cook Unavailability & Backup: Design
2	
3	| Field | Value |
4	|---|---|
5	| Module | MOD-07 · Code `BKP` |
6	| Spec | [`spec.md`](spec.md) |
7	| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
8	| Baseline | `requirement.md` v0.3 |
9	| Status | Draft |
10	
11	## 1. Summary
12	
13	A cook reports one or more days off. For each affected meal the system at once picks the **nearest** active cook whose capabilities meet the meal's dietary needs and who has spare capacity, and moves the meal there inside the capacity transaction. Meals no cook can take become `UNFULFILLED`, are not charged, and raise a high-severity ops alert. Ops can then assign by hand, still within capacity.
14	
15	## 2. Spec Deltas (v0.3)
16	
17	| Spec item | v0.3 decision | Design |
18	|---|---|---|
19	| BKP-WF-02 step 4 (Q-19a) | D-13: **nearest** cook with spare capacity | Sort candidates by distance; ranking only breaks ties |
20	| BKP-WF-03 step 3 (Q-19b, P1) | D-14: customer gets a **refund for that meal** | `UNFULFILLED` is not billable; MOD-13 returns the meal price (form per Q-13 default: credit) |
21	| BKP-RL-02, step 2 | D-15: cooks who don't match the diet are skipped, even if nearer | Diet filter before distance |
22	| BKP-RL-05, C-3 | D-19: customer pays the original price; backup cook gets their own price; Dabba absorbs the difference | Meal keeps `meal_price_paise`; `current_cook_price_paise` = backup cook's current price |
23	| BKP-RL-03, BR-01 | D-05: capacity wins over the lunch guarantee | No capacity override anywhere |
24	
25	## 3. Interim Defaults
… (cut; 184 lines in full)
```

</details>

🔧 **Bash** — Read BKP plan and test cases

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules/MOD-07-cook-unavailability-backup" && sed -n 20,86p plan.md; sed -n 10,90p test-cases.md
```

<details><summary>Result</summary>

```
| Needs | Why |
|---|---|
| MOD-02 COOK | `activeCooks`, `dietMatches`, `currentPrice`, `cutoffAt` |
| MOD-06 ORD | `tryAssign` (`forBackup`, `allowAfterCutoff`), `moveToCook`, `transition`, `spare`, `cook_rank` |
| MOD-05 CHG | `chg.billable` (`UNFULFILLED` not billable) |
| MOD-01 IAM | `user.deactivated` event |
| CORE-T-10, CORE-T-11 | Distance; in-app notification feed |

## 3. Build Order

1. Schema → 2. Report and withdraw → 3. Backup engine → 4. Unfulfilled and manual assign → 5. Other triggers → 6. Subscriber notices → 7. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| BKP-T-01 | Migration `007_bkp.sql`: `cook_unavailability` (unique active per cook/date), `backup_assignment` (insert-only triggers) | `server/migrations/007_bkp.sql` | design 4 | ORD-T-01 |
| BKP-T-02 | Settings `bkp.distanceFrom = DELIVERY_ADDRESS`, `bkp.maxDistanceKm = 8` (0 disables) | `server/seed/settings.js` | Q-19c default, design 3 | CORE-T-04 |
| BKP-T-03 | `POST /cook/unavailability { dates[], reason, note }`: working days, today to +60, duplicates ignored, one row per date; run backup per date in order; publish `cook.unavailable`; return moved / unfulfilled per date. `GET /cook/unavailability` | `modules/bkp/routes.js`, `service.js` | BKP-WF-01, BKP-EC-01, -04, BKP-SEC-01, Q-18 default | BKP-T-01 |
| BKP-T-04 | `POST /ops/cooks/:id/unavailability` (OPS) with `reported_by` = ops user | `routes.js` | Q-37 default | BKP-T-03 |
| BKP-T-05 | `runBackup(unavailabilityId)`: meals `SCHEDULED`/`LOCKED`; most restrictive diet first; per meal one `BEGIN IMMEDIATE`; filters in order (other active cooks, not unavailable → diet → spare → distance ≤ max); sort distance then rank; `tryAssign` then `moveToCook('AUTO')`; else `UNFULFILLED`; write `backup_assignment` with candidates and main reason; set `processed_at`; publish `meal.reassigned` / `meal.unfulfilled` | `modules/bkp/engine.js` | BKP-WF-02, BKP-RL-01, -02, -04, -05, BKP-EC-02, -03, D-13, D-15, D-19 | BKP-T-01, ORD-T-04 |
| BKP-T-06 | No-backup path: `UNFULFILLED` is not billable (FIN credits the meal price); `meal.unfulfilled` feeds OPS alert `NO_BACKUP` | `engine.js` | BKP-WF-03, BKP-RL-03, D-14 | BKP-T-05 |
| BKP-T-07 | `POST /ops/meals/:id/assign { cookId }` for `SCHEDULED`, `LOCKED`, `UNFULFILLED` before 12:30: diet check (422 `DIET_MISMATCH`, no override) and `tryAssign` (409 `CAPACITY_FULL`); `UNFULFILLED → LOCKED`; logged `OPS_MANUAL` with `decided_by` | `service.js` | BKP-WF-03 step 4, BKP-SEC-03, OPS-RL-03 | BKP-T-05 |
| BKP-T-08 | Listeners: `user.deactivated` (cook) → `DEACTIVATED` rows for every future working day with meals, then backup; `subscription.activated` → backup for new meals on a day already reported off | `service.js` | IAM-EC-03, design 5.5 | BKP-T-05 |
| BKP-T-09 | `POST /cook/unavailability/:id/withdraw` → `WITHDRAWN`; moved meals stay where they are | `service.js` | BKP-WF-05, Q-61 default | BKP-T-03 |
… (cut; 148 lines in full)
```

</details>

🔧 **Bash** — Check ORD hooks and status table for BKP

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && grep -n "original_cook\|backup" server/migrations/005_ord.sql; grep -n "UNFULFILLED\|ALLOWED" -A0 server/src/modules/ord/status.js | head; sed -n '/ALLOWED = /,/};/p' server/src/modules/ord/status.js; grep -n "12:30" modules/DESIGN.md modules/MOD-12*/design.md modules/MOD-06*/design.md requirement.md | head; grep -n "ORD-TC-13\|ORD-TC-23" modules/MOD-06*/test-cases.md; grep -n "setUnavailabilityCheck\|unavailab" -B2 -A8 server/src/modules/ord/capacity.js | head -50
```

<details><summary>Result</summary>

```
17:  original_cook_id    INTEGER NOT NULL REFERENCES cook_profile(user_id),
12:  'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS'];
15:export const ALLOWED = Object.freeze({
17:  SCHEDULED: ['SKIPPED', 'PAUSED', 'LOCKED', 'CANCELLED_LATE', 'CANCELLED_BY_OPS', 'UNFULFILLED'],
20:  LOCKED: ['READY', 'CANCELLED_LATE', 'UNFULFILLED', 'OUT_FOR_DELIVERY'],
23:  UNFULFILLED: ['LOCKED'],
31:export const FINAL = ['DELIVERED', 'FAILED', 'CANCELLED_LATE', 'CANCELLED_BY_OPS', 'UNFULFILLED', 'SKIPPED', 'PAUSED'];
34:  return (ALLOWED[from] ?? []).includes(to);
export const ALLOWED = Object.freeze({
  HELD: ['SCHEDULED'],
  SCHEDULED: ['SKIPPED', 'PAUSED', 'LOCKED', 'CANCELLED_LATE', 'CANCELLED_BY_OPS', 'UNFULFILLED'],
  SKIPPED: ['SCHEDULED'],
  PAUSED: ['SCHEDULED'],
  LOCKED: ['READY', 'CANCELLED_LATE', 'UNFULFILLED', 'OUT_FOR_DELIVERY'],
  READY: ['OUT_FOR_DELIVERY', 'CANCELLED_LATE'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  UNFULFILLED: ['LOCKED'],
  DELIVERED: [],
  FAILED: [],
  CANCELLED_LATE: [],
  CANCELLED_BY_OPS: [],
});

/** Final statuses: the meal's outcome is known (MOD-13 settles these). */
export const FINAL = ['DELIVERED', 'FAILED', 'CANCELLED_LATE', 'CANCELLED_BY_OPS', 'UNFULFILLED', 'SKIPPED', 'PAUSED'];
… (cut; 86 lines in full)
```

</details>

🔧 **Bash** — Check settings and BKP spec rules

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && grep -n "dlv\.\|ops\." server/seed/settings.js | head; grep -n "BKP-RL\|BKP-EC\|BKP-SEC\|BKP-WF-0[1-5]" modules/MOD-07*/spec.md | head -40
```

<details><summary>Result</summary>

```
38:### BKP-WF-01 Cook reports unavailability
41:3. The system records an `Unavailability` and starts BKP-WF-02 straight away for each affected date.
43:### BKP-WF-02 Automatic backup
50:6. If no candidate is left, mark the meal `UNFULFILLED` (BKP-WF-03).
52:### BKP-WF-03 No backup available
58:### BKP-WF-04 Subscriber is told
61:### BKP-WF-05 Cook withdraws the report
89:| BKP-RL-01 | Backup never exceeds the backup cook's capacity. | FR-31, BR-03 |
90:| BKP-RL-02 | Backup never sends a meal to a cook who cannot meet the subscriber's dietary needs. | FR-32 |
91:| BKP-RL-03 | If no cook qualifies, the meal is `UNFULFILLED`, not billed, and ops is alerted. | D-05, FR-15, FR-70 |
92:| BKP-RL-04 | Reassignment runs without ops action. | FR-30 |
93:| BKP-RL-05 | Which cook is paid, and at which price, follows Q-19a / C-3. Until decided, the subscriber is not charged more than their own subscription price. | C-3 |
99:| BKP-EC-01 | Cook reports after the cut-off on the day | Still reassigned if any cook has capacity; else `UNFULFILLED` |
100:| BKP-EC-02 | Two cooks drop out at once and compete for the same backup slots | Atomic capacity check; meals that miss become `UNFULFILLED` |
101:| BKP-EC-03 | Subscriber is Jain and only non-Jain cooks have room | `UNFULFILLED` (BKP-RL-02) |
102:| BKP-EC-04 | Cook reports a whole week off | One unavailability per date; each date runs separately |
103:| BKP-EC-05 | Backup cook is far from the subscriber | Distance rule **Q-19a**; delivery routing **Q-20** |
138:| BKP-SEC-01 | A cook can report unavailability only for themselves. Whether ops may report on a cook's behalf is **Q-37**. Each report records who made it. | SEC-B02, SEC-B07 |
139:| BKP-SEC-02 | A backup cook gets only what the original cook would get for the meal (dish and dietary notes), nothing more. | SEC-B03 |
140:| BKP-SEC-03 | Every manual assignment by ops is written to the audit log and still passes the capacity check. | SEC-B07, BR-03 |
146:| BKP-WF-01 step 2 | Accept same-day reports (a cook may fall sick in the morning) |
147:| BKP-WF-01 step 1 | Reason list: sick, gas empty, festival, other (the three examples from `[02:14]` plus "other") |
148:| BKP-WF-03 step 1 | An `UNFULFILLED` meal is not billed (follows from FR-15) |
149:| BKP-RL-05 | Subscriber not charged more than their own price for a backup meal (until Q-19a) |
```

</details>

🔧 **Bash** — Meal schema and cook service helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && sed -n 1,40p ../migrations/005_ord.sql; grep -n "export function activeCooks\|export function dietMatches\|export function profileOf\|export function currentPrice" -A12 modules/cook/service.js | head -70
```

<details><summary>Result</summary>

```
-- 005_ord.sql: MOD-06 ORD, the meal table and its history (ORD design Section 4).
-- Pulled forward into slot 3 (ORD-T-01). One lunch, one person, one working day; only
-- ord.transition writes meal.status; meal_event is insert-only.
--
-- Doc conflict (reported): design 4 makes `code` UNIQUE but builds it from a *daily* sequence
-- (design 5.2), which repeats every day. Built as UNIQUE (date, code).

CREATE TABLE meal (
  id                  INTEGER PRIMARY KEY,
  code                TEXT NOT NULL,                 -- box label, e.g. 'D7K2-0142'
  date                TEXT NOT NULL,                 -- working day, IST
  subscription_id     INTEGER REFERENCES subscription(id),
  purchase_id         INTEGER REFERENCES subscription_purchase(id),
  trial_id            INTEGER REFERENCES trial(id),
  subscriber_id       INTEGER NOT NULL REFERENCES user(id),
  cook_id             INTEGER NOT NULL REFERENCES cook_profile(user_id),
  original_cook_id    INTEGER NOT NULL REFERENCES cook_profile(user_id),
  delivery_address_id INTEGER NOT NULL REFERENCES saved_address(id),
  cutoff_at           TEXT NOT NULL,
  diet_snapshot_json  TEXT NOT NULL,
  cook_price_paise    INTEGER NOT NULL,
  commission_paise    INTEGER NOT NULL,
  meal_price_paise    INTEGER NOT NULL,
  current_cook_price_paise INTEGER NOT NULL,
  status              TEXT NOT NULL CHECK (status IN ('HELD','SCHEDULED','SKIPPED','PAUSED','LOCKED',
… (cut; 81 lines in full)
```

</details>

**🤖 Claude:**

Slot 6 (FIN) is done and tests pass (215 total, 0 failing). I'm now building slot 7, BKP (backup cooks), and checking the ORD and IAM hooks it relies on.

🔧 **Bash** — Check IAM event, ORD reads, diet snapshot, notify

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && grep -rn "user.deactivated" modules/iam/*.js | head -3; grep -n "backupFor\|export function subscriberMeals" -A3 modules/ord/reads.js | head -30; grep -n "dietSnapshot\|export function dietSnapshot" -A6 modules/ord/meals.js | head -20; grep -n "export function send" -A3 core/notify.js; grep -n "distanceKm" core/geo.js
```

<details><summary>Result</summary>

```
modules/iam/iam.test.js:205:  // IAM's part: user.deactivated is published after commit with the cook's id and role.
modules/iam/iam.test.js:208:  const off = bus.on('user.deactivated', (e) => seen.push(e.payload));
modules/iam/iam.test.js:357:test('IAM-TC-23 user.created and user.deactivated published after commit', () => {
63:          backupFor: m.original_cook_id !== m.cook_id ? areaOf(m.original_cook_id) : null,
64-        };
65-      }),
66-  };
--
116:export function subscriberMeals(userId, { from, to }) {
117-  const conn = db();
118-  const owned = conn.prepare(`SELECT id FROM subscription WHERE owner_id = ?`).all(userId).map((r) => r.id);
119-  const memberIds = owned.length
37:export function dietSnapshot(userId, conn) {
38-  const { codes, note } = dietOf(userId, conn);
39-  return JSON.stringify({ codes, note });
40-}
41-
42-/**
43- * diet.changed listener: rewrite the snapshot on the user's HELD and SCHEDULED meals; LOCKED and
--
47:  return tx.immediate((c) => repo.setDietSnapshot(userId, dietSnapshot(userId, c), nowIso(), c), conn);
48-}
49-
50-// ---------------------------------------------------------------------------
51-// ORD-T-08 (pulled forward into slot 4 for CHG-AC-06): when a cook's start time or the setting
… (cut; 39 lines in full)
```

</details>

🔧 **Bash** — Read subscriberMeals and IAM deactivation publish

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && grep -rn "'user.deactivated'" modules/iam/ | grep publish; sed -n 116,181p modules/ord/reads.js; grep -n "areaOf" -A5 modules/ord/reads.js | head -8; ls modules/iam; grep -n "COOKING\|cook\b" modules/iam/service.js | grep -in deactiv | head
```

<details><summary>Result</summary>

```
modules/iam/service.js:214:    publish('user.deactivated', { userId: id, role: u.role, by: byUser?.id ?? null, reason, sessionsEnded: ended }, conn);
export function subscriberMeals(userId, { from, to }) {
  const conn = db();
  const owned = conn.prepare(`SELECT id FROM subscription WHERE owner_id = ?`).all(userId).map((r) => r.id);
  const memberIds = owned.length
    ? conn.prepare(`SELECT DISTINCT user_id FROM subscription_member WHERE subscription_id IN (${owned.map(() => '?').join(',')})`).all(...owned).map((r) => r.user_id)
    : [];
  const ids = [...new Set([userId, ...memberIds])];
  const start = from ?? calendar.today();
  const end = to ?? calendar.addDays(start, 31);
  const rows = repo.list({ subscriberIds: ids, from: start, to: end }).filter((m) => m.status !== 'HELD');
  // A member's meals are visible to the owner only for the owner's subscriptions.
  const visible = rows.filter((m) => m.subscriber_id === userId || owned.includes(m.subscription_id));
  return {
    items: visible.map((m) => {
      const p = cook.profileOf(m.cook_id);
      return {
        id: m.id,
        date: m.date,
        subscriberId: m.subscriber_id,
        subscriptionId: m.subscription_id,
        trialId: m.trial_id,
        status: m.status,
        dish: dishOn(m.cook_id, m.date),
        cook: { id: m.cook_id, displayName: p?.display_name ?? null, areaName: p?.area_name ?? null },
… (cut; 83 lines in full)
```

</details>

🔧 **Bash** — Check dishOn, rankScore, publish

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src" && grep -n "function dishOn" -A8 modules/ord/reads.js; grep -n "export function rankScore" -A8 modules/ord/rank.js; grep -n "export function publish" -A12 core/bus.js | head -16; grep -n "^import" modules/ord/reads.js
```

<details><summary>Result</summary>

```
19:function dishOn(cookId, date) {
20-  return cook.menuFor(cookId, calendar.mondayOf(date))?.days.find((d) => d.date === date)?.dishName ?? null;
21-}
22-
23-function isFinal(cookId, date) {
24-  return calendar.isAtOrAfterCutoff(cook.cutoffAt(cookId, date), now());
25-}
26-
27-function needDate(date) {
54:export function rankScore(cookId, conn = db()) {
55-  const row = conn.prepare('SELECT score FROM cook_rank WHERE cook_id = ?').get(cookId);
56-  if (row) return row.score;
57-  rebuildRanking();
58-  return conn.prepare('SELECT score FROM cook_rank WHERE cook_id = ?').get(cookId)?.score ?? DEFAULT_MEAN;
59-}
60-
61-export function rankingRows(conn = db()) {
62-  return conn
29:export function publish(type, payload = {}, conn = db()) {
30-  const createdAt = nowIso();
31-  const { lastInsertRowid } = conn
32-    .prepare('INSERT INTO domain_event (type, payload_json, created_at) VALUES (?, ?, ?)')
33-    .run(type, JSON.stringify(payload), createdAt);
34-  const event = { id: Number(lastInsertRowid), type, payload, createdAt };
35-  afterCommit(() => dispatch(event), conn);
… (cut; 41 lines in full)
```

</details>

**🤖 Claude:**

Writing the BKP migration, settings and ORD hooks.

🔧 **Bash** — Write BKP migration, settings and ORD hook

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && cat > migrations/007_bkp.sql <<'EOF'
-- 007_bkp.sql: MOD-07 BKP, cook days off and backup decisions (BKP design Section 4).
-- backup_assignment is insert-only: one row per decision, with the candidates considered.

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
CREATE INDEX unavail_date ON cook_unavailability(date);

CREATE TABLE backup_assignment (
  id                  INTEGER PRIMARY KEY,
  meal_id             INTEGER NOT NULL REFERENCES meal(id),
  unavailability_id   INTEGER REFERENCES cook_unavailability(id),
  original_cook_id    INTEGER NOT NULL,
  backup_cook_id      INTEGER,                     -- NULL when UNFULFILLED
  distance_km         REAL,
  candidates_json     TEXT NOT NULL,               -- cooks considered and why each was dropped
  method              TEXT NOT NULL CHECK (method IN ('AUTO','OPS_MANUAL')),
  reason_not_assigned TEXT CHECK (reason_not_assigned IN ('NO_DIET_MATCH','NO_CAPACITY','NONE_IN_RANGE','NO_ACTIVE_COOK')),
  decided_at          TEXT NOT NULL,
… (cut; 86 lines in full)
```

<details><summary>Result</summary>

```
12:    min: 0,
13:    max: 240,
23:    min: 30,
```

</details>

🔧 **Bash** — See append-only trigger style

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "TRIGGER" -A2 migrations/006_chg.sql | head -8
```

<details><summary>Result</summary>

```
(Bash completed with no output)
```

</details>

🔧 **Bash** — Find how append-only is enforced

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -rn "append\|TRIGGER\|appendOnly" migrations/*.sql src/core/db.js | head -10
```

<details><summary>Result</summary>

```
migrations/006_chg.sql:34:-- @append-only meal_change
migrations/000_core.sql:25:-- @append-only setting_history
migrations/000_core.sql:35:-- @append-only domain_event
migrations/007_bkp.sql:35:CREATE TRIGGER backup_assignment_no_update BEFORE UPDATE ON backup_assignment
migrations/007_bkp.sql:36:BEGIN SELECT RAISE(ABORT, 'backup_assignment is append-only'); END;
migrations/007_bkp.sql:37:CREATE TRIGGER backup_assignment_no_delete BEFORE DELETE ON backup_assignment
migrations/007_bkp.sql:38:BEGIN SELECT RAISE(ABORT, 'backup_assignment is append-only'); END;
migrations/002_cook.sql:56:-- @append-only capacity_version
migrations/002_cook.sql:67:-- @append-only price_version
migrations/013_fin.sql:28:-- @append-only payment_event
```

</details>

**🤖 Claude:**

Using the house `@append-only` marker instead of hand-written triggers.

🔧 **Bash** — Switch to append-only marker

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='migrations/007_bkp.sql'
s=open(p).read()
s=s[:s.index("CREATE TRIGGER")].rstrip()+"\n"
s=s.replace("CREATE TABLE backup_assignment (","-- @append-only backup_assignment\nCREATE TABLE backup_assignment (")
open(p,'w').write(s)
EOF
tail -5 migrations/007_bkp.sql; sed -n 26,30p migrations/013_fin.sql
```

<details><summary>Result</summary>

```
  decided_at          TEXT NOT NULL,
  decided_by          INTEGER REFERENCES user(id)  -- NULL = system
);
CREATE INDEX backup_meal ON backup_assignment(meal_id);
CREATE INDEX backup_unavail ON backup_assignment(unavailability_id);
  received_at      TEXT NOT NULL
);
-- @append-only payment_event

CREATE TABLE refund (
```

</details>

🔧 **Bash** — Fix marker; write BKP repo

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='migrations/007_bkp.sql'
s=open(p).read()
s=s.replace("-- @append-only backup_assignment\n","")
s=s.replace("CREATE INDEX backup_meal","-- @append-only backup_assignment\nCREATE INDEX backup_meal")
open(p,'w').write(s)
EOF
mkdir -p src/modules/bkp && cat > src/modules/bkp/repo.js <<'EOF'
// MOD-07 BKP data access (BKP design Section 4): cook_unavailability, backup_assignment (insert only).

import { db } from '../../core/db.js';

export function insertUnavailability({ cookId, date, reason, note, at, by }, conn = db()) {
  const r = conn
    .prepare(
      `INSERT INTO cook_unavailability (cook_id, date, reason, note, reported_at, reported_by, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
    )
    .run(cookId, date, reason, note ?? null, at, by);
  return Number(r.lastInsertRowid);
}

export function unavailabilityById(id, conn = db()) {
  return conn.prepare('SELECT * FROM cook_unavailability WHERE id = ?').get(id) ?? null;
}

export function activeOn(cookId, date, conn = db()) {
  return conn.prepare(`SELECT * FROM cook_unavailability WHERE cook_id = ? AND date = ? AND status = 'ACTIVE'`).get(cookId, date) ?? null;
}

… (cut; 100 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

**🤖 Claude:**

Now the backup engine.

🔧 **Bash** — Check money/geo exports

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "^export" src/core/money.js src/core/geo.js; grep -n "addressById" src/modules/sub/service.js | head -3
```

<details><summary>Result</summary>

```
src/core/money.js:7:export function assertPaise(value, name = 'amount') {
src/core/money.js:13:export function rupeesToPaise(rupees) {
src/core/money.js:22:export function mulDivHalfUp(a, b, c) {
src/core/money.js:46:export function roundHalfUp(value) {
src/core/money.js:57:export function percentOf(paise, percent) {
src/core/money.js:67:export function sum(amounts) {
src/core/money.js:86:export function formatRupees(paise, { symbol = true, paise: showPaise = true } = {}) {
src/core/money.js:96:export const money = { assertPaise, rupeesToPaise, mulDivHalfUp, roundHalfUp, percentOf, sum, formatRupees };
src/core/money.js:97:export default money;
src/core/geo.js:14:export function haversineKm(a, b) {
src/core/geo.js:24:export function roundKm(km) {
src/core/geo.js:29:export function distanceKm(a, b) {
src/core/geo.js:34:export function withinKm(a, b, radiusKm) {
src/core/geo.js:38:export const geo = { haversineKm, roundKm, distanceKm, withinKm };
src/core/geo.js:39:export default geo;
44:  const a = repo.addressById(id, conn);
51:  return addressDto(repo.addressById(id));
59:  return addressDto(repo.addressById(id));
```

</details>

🔧 **Write** `server/src/modules/bkp/engine.js` (131 lines)

🔧 **Bash** — Check ord/sub service exports

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "export const ord = " -A12 src/modules/ord/service.js; grep -n "export const sub = " -A3 src/modules/sub/service.js; grep -n "export function spare" -A5 src/modules/ord/capacity.js
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/bkp/engine.js (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
16:export const ord = {
17-  transition,
18-  canMove,
19-  FINAL,
20-  tryAssign: capacity.tryAssign,
21-  holdMeal: capacity.holdMeal,
22-  confirmHeld: capacity.confirmHeld,
23-  releaseHeld: capacity.releaseHeld,
24-  assignMeal: capacity.assignMeal,
25-  reschedule: capacity.reschedule,
26-  moveToCook: capacity.moveToCook,
27-  setDayAddress: capacity.setDayAddress,
28-  committed: capacity.committed,
497:export const sub = {
498-  subscriptionById: (id, conn) => repo.subscriptionById(id, conn),
499-  memberOf: (subscriptionId, userId, conn) => repo.memberOf(subscriptionId, userId, conn),
500-  membersOf: (subscriptionId, conn) => repo.membersOf(subscriptionId, conn),
27:export function spare(cookId, date, conn) {
28-  return Math.max(0, cook.capacityOn(cookId, date) - committed(cookId, date, conn));
29-}
30-
31-/** Highest committed count on any day ≥ fromDate → { peak, days } (COOK capacity reduction, COOK-WF-03). */
32-export function maxCommittedFrom(cookId, fromDate, conn) {
```

</details>

🔧 **Bash** — Rest of ord and sub service objects

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 28,50p src/modules/ord/service.js; sed -n 497,505p src/modules/sub/service.js
```

<details><summary>Result</summary>

```
  committed: capacity.committed,
  spare: capacity.spare,
  maxCommittedFrom: capacity.maxCommittedFrom,
  setUnavailabilityCheck: capacity.setUnavailabilityCheck,
  refreshDietSnapshots,
  rankScore,
  mealById: (id, conn) => repo.mealById(id, conn),
  mealOf: (subscriberId, date, conn) => repo.mealOf(subscriberId, date, conn),
  meals: (filter, conn) => repo.list(filter, conn),
  events: (mealId, conn) => repo.eventsOf(mealId, conn),
  setSettled: (id, at, conn) => repo.setSettled(id, at, conn),
};

export default ord;
export const sub = {
  subscriptionById: (id, conn) => repo.subscriptionById(id, conn),
  memberOf: (subscriptionId, userId, conn) => repo.memberOf(subscriptionId, userId, conn),
  membersOf: (subscriptionId, conn) => repo.membersOf(subscriptionId, conn),
  addressById: (id, conn) => repo.addressById(id, conn),
  dietOf: (userId, conn) => repo.dietOf(userId, conn),
};
```

</details>

🔧 **Bash** — Write BKP notices

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/bkp" && python3 - <<'EOF'
p='engine.js'
s=open(p).read()
s=s.replace("import { moveToCook } from '../ord/capacity.js';\n","")
s=s.replace("        moveToCook(c, meal.id,","        ord.moveToCook(c, meal.id,")
open(p,'w').write(s)
EOF
cat > notify.js <<'EOF'
// MOD-07 BKP subscriber notices (BKP-T-10; BKP design 5.4; BKP-WF-04, Q-45 default: told, not asked).
// In-app notification on a move or an unfulfilled lunch, and the note GET /meals shows on the meal.

import { db } from '../../core/db.js';
import { send } from '../../core/notify.js';
import { formatRupees } from '../../core/money.js';
import { cook } from '../cook/service.js';
import { dishOn } from '../ord/reads.js';
import * as repo from './repo.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dayLabel(date) {
  const d = new Date(`${date}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function tellMoved(meal, unavailability, conn = db()) {
  const p = cook.profileOf(meal.cook_id, conn);
  const dish = dishOn(meal.cook_id, meal.date);
  send(
    meal.subscriber_id,
… (cut; 65 lines in full)
```

<details><summary>Result</summary>

```
44:    return repo.profileOf(cookId, c);
55:  const p = repo.profileOf(cookId, conn) ?? ensureProfile(cookId, conn);
65:  const p = repo.profileOf(cookId, conn);
```

</details>

🔧 **Bash** — Check cook.profileOf signature

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && grep -n "export const cook = " -A3 cook/service.js; grep -n "profileOf" cook/service.js | grep "profileOf:"
```

<details><summary>Result</summary>

```
514:export const cook = { capacityOn, currentPrice, priceSplit, cutoffAt, startTimeOn, dietMatches, menuFor, activeCooks, ensureProfile, isTakingOrders, profileOf: (id, conn) => repo.profileOf(id, conn) };
515-export default cook;
514:export const cook = { capacityOn, currentPrice, priceSplit, cutoffAt, startTimeOn, dietMatches, menuFor, activeCooks, ensureProfile, isTakingOrders, profileOf: (id, conn) => repo.profileOf(id, conn) };
```

</details>

**🤖 Claude:**

Now the BKP service (report, withdraw, manual assign, listeners, ops reads).

🔧 **Write** `server/src/modules/bkp/service.js` (244 lines)

🔧 **Bash** — Write BKP routes and module; check registry

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules" && cat > bkp/routes.js <<'EOF'
// MOD-07 BKP routes (BKP design Section 6). The cook route uses req.user.id; a cookId in the body is
// dropped by validate() (BKP-SEC-01). Ops reports record reported_by = the ops user (Q-37 default).

import { Router } from 'express';
import { auth, guard } from '../../core/auth.js';
import { fail, validate } from '../../core/errors.js';
import * as service from './service.js';

const schemas = {
  report: {
    dates: { type: 'array', required: true, min: 1, max: 60, items: { type: 'string' } },
    reason: { type: 'string', required: true, enum: service.REASONS },
    note: { type: 'string', max: 300 },
  },
  assign: { cookId: { type: 'int', required: true, min: 1 } },
};

function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw fail('NOT_FOUND', 'Not found');
  return id;
}
const q = (req) => Object.fromEntries(Object.entries(req.query).filter(([, v]) => v !== ''));

export function bkpRoutes() {
  const r = Router();
  const cookOnly = [auth(), guard('COOK')];
  const ops = [auth(), guard('OPS')];

… (cut; 71 lines in full)
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/bkp/service.js (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
// Module registry. Each module (added in its build slot, PLAN.md Section 2) exports:
//
//   export default {
//     code: 'iam',                 // module code, lower case
//     routes: () => Router,        // optional: Express router mounted under /api/v1
//     init: () => void,            // optional: subscribe bus handlers, set auth resolver, add upload rules
//     jobs: [ { name, schedule, run } ],   // optional: scheduler jobs (core/jobs.js)
//   };
//
// Settings keys are declared in server/seed/settings.js; seed data in server/seed/.
// Order follows the build order: MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12.

import iam from './iam/index.js';
import cook from './cook/index.js';
import sub from './sub/index.js';
import chg from './chg/index.js';
import ord from './ord/index.js';
import fin from './fin/index.js';

export const modules = [iam, cook, sub, chg, ord, fin];

export default modules;
52:// A field rule: { type: 'string'|'int'|'number'|'bool'|'date'|'time'|'array'|'object',
54://   items: rule (arrays), fields: schema (objects) }
101:    case 'array': {
… (cut; 27 lines in full)
```

</details>

🔧 **Bash** — Register BKP and run tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && python3 - <<'EOF'
p='src/modules/index.js'
s=open(p).read()
s=s.replace("import fin from './fin/index.js';","import fin from './fin/index.js';\nimport bkp from './bkp/index.js';")
s=s.replace("export const modules = [iam, cook, sub, chg, ord, fin];","export const modules = [iam, cook, sub, chg, ord, fin, bkp];")
open(p,'w').write(s)
EOF
sed -i '' "s/items: { type: 'string' } }/items: { type: 'date' } }/" src/modules/bkp/routes.js
npm test 2>&1 | grep -E "^✖|^ℹ (tests|pass|fail|todo)"
```

<details><summary>Result</summary>

```
ℹ tests 215
ℹ pass 204
ℹ fail 0
ℹ todo 8
```

</details>

**🤖 Claude:**

Tests next. Checking diet codes, the rank table, the IAM deactivate route and how ORD tests open extra connections.

🔧 **Bash** — Check diet codes, rank table, deactivate route

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "dietCapabilityCodes" -A6 seed/settings.js | head -8; grep -n "function capabilitiesFor" -A8 src/modules/cook/service.js; grep -n "cook_rank" -A6 migrations/005_ord.sql | head -8; grep -n "deactivate" src/modules/iam/routes.js; grep -n "dietCodes\|JAIN" src/modules/sub/service.js | head -5; grep -n "setRatingStats" src/modules/ord/ord.test.js | head -3
```

<details><summary>Result</summary>

```
46:    key: 'cook.dietCapabilityCodes',
47-    type: 'list',
48-    default: ['JAIN', 'VEG', 'NO_PEANUT', 'NO_TREE_NUT', 'NO_DAIRY', 'NO_GLUTEN', 'NO_SOY', 'NO_SESAME', 'NO_EGG'],
49-    min: 1,
50-    description:
51-      'Dietary needs a cook can declare they always meet; subscriber need X matches capability X (JAIN, VEG) or NO_X (allergens). Jain implies veg (Until Q-05 is answered)',
52-  },
127:export function capabilitiesFor(need) {
128-  if (need === 'JAIN') return ['JAIN'];
129-  if (need === 'VEG') return ['VEG', 'JAIN'];
130-  return [`NO_${need}`];
131-}
132-
133-/** True if every need maps to a capability the cook has. The free-text note is not matched. */
134-export function dietMatches(cookId, needs = []) {
135-  const has = new Set(repo.capabilitiesOf(cookId));
57:CREATE TABLE cook_rank (
58-  cook_id     INTEGER PRIMARY KEY REFERENCES cook_profile(user_id),
59-  score       REAL NOT NULL,
60-  rating_part REAL NOT NULL,
61-  boost_part  REAL NOT NULL,
62-  updated_at  TEXT NOT NULL
63-);
32:  deactivate: { reason: { type: 'string', max: 500 } },
70:  r.post('/admin/users/:id/deactivate', auth(), guard('OPS'), (req, res) =>
… (cut; 34 lines in full)
```

</details>

🔧 **Bash** — Find ORD todos and helpers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && grep -n "ORD-TC-13\|ORD-TC-23" src/modules/ord/ord.test.js; grep -n "export function rebuildRanking" src/modules/ord/rank.js; grep -n "export function deactivate" -A5 src/modules/iam/service.js | head -8
```

<details><summary>Result</summary>

```
242:test('ORD-TC-13 Capacity wins over the lunch guarantee', { todo: 'backup run is MOD-07 BKP (slot 7); see bkp.test.js' }, () => {});
331:test('ORD-TC-23 Backup ranks by distance first', { todo: 'backup order is MOD-07 BKP (slot 7); see bkp.test.js' }, () => {});
39:export function rebuildRanking(conn) {
206:export function deactivate(byUser, id, { reason = null } = {}) {
207-  tx.immediate((conn) => {
208-    const u = userOrFail(id, conn);
209-    if (u.status === 'DEACTIVATED') throw fail('INVALID_STATE', 'This account is already deactivated', { userId: id });
210-    // Analyst proposal: an ops user cannot deactivate their own account, so the last ops account cannot lock everyone out.
211-    if (byUser?.id === id) throw fail('INVALID_STATE', 'You cannot deactivate your own account', { userId: id });
```

</details>

**🤖 Claude:**

Writing `bkp.test.js` (with ORD-TC-13 and TC-23 moved here from their todo placeholders).

🔧 **Write** `server/src/modules/bkp/bkp.test.js` (377 lines)

🔧 **Bash** — Remove ORD todos; run BKP tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -i '' "/ORD-TC-13 Capacity wins over the lunch guarantee', { todo/d; /ORD-TC-23 Backup ranks by distance first', { todo/d" src/modules/ord/ord.test.js && grep -c "ORD-TC-13\|ORD-TC-23" src/modules/ord/ord.test.js; grep -n "CREATE TABLE notification" -A4 migrations/000_core.sql | head -5; node --test src/modules/bkp/bkp.test.js 2>&1 | grep -E "^✖|Error|actual:|expected:|^ℹ (pass|fail)" | head -50
```

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/server/src/modules/bkp/bkp.test.js (file state is current in your context — no need to Read it back)
```

</details>

<details><summary>Result</summary>

```
0
52:CREATE TABLE notification (
53-  id          INTEGER PRIMARY KEY,
54-  user_id     INTEGER NOT NULL,
55-  kind        TEXT NOT NULL,
56-  title       TEXT NOT NULL,
✖ BKP-TC-28 Backup cook sees only dish and diet (6.473246ms)
ℹ pass 30
ℹ fail 1
✖ failing tests:
✖ BKP-TC-28 Backup cook sees only dish and diet (6.473246ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
    actual: undefined,
    expected: [ 'JAIN', 'VEG', 'PEANUT' ],
```

</details>

🔧 **Bash** — See cook day meal shape

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -n 50,66p src/modules/ord/reads.js
```

<details><summary>Result</summary>

```
    capacity: cook.capacityOn(cookId, date),
    byStatus,
    dietGroups: [...groups].map(([k, count]) => ({ codes: k ? k.split(',') : [], count })).sort((a, b) => b.count - a.count),
    meals: rows
      .filter((m) => COOKED.includes(m.status) || m.status === 'CANCELLED_LATE')
      .map((m) => {
        const diet = JSON.parse(m.diet_snapshot_json);
        return {
          code: m.code,
          status: m.status,
          diet: diet.codes,
          note: diet.note,
          readyAt: m.ready_at,
          backupFor: m.original_cook_id !== m.cook_id ? areaOf(m.original_cook_id) : null,
        };
      }),
  };
```

</details>

🔧 **Bash** — Fix assertion; run all tests

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && sed -i '' "s/  assert.deepEqual(moved.diet.codes, JAIN_PEANUT.codes);/  assert.deepEqual(moved.diet, JAIN_PEANUT.codes);\n  assert.ok(moved.backupFor); \/\/ flagged as a backup meal/" src/modules/bkp/bkp.test.js && npm test 2>&1 | grep -E "^✖|^ℹ (tests|pass|fail|todo|skipped)"
```

<details><summary>Result</summary>

```
ℹ tests 244
ℹ pass 235
ℹ fail 0
ℹ skipped 3
ℹ todo 6
[This command modified 1 file you've previously read: src/modules/bkp/bkp.test.js. Call Read before editing.]
```

</details>

**🤖 Claude:**

All green: 244 tests, 235 pass. Now the BKP screens; checking where the customer meal calendar gets its data.

🔧 **Bash** — Find meal data for customer calendar

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && grep -n "export function subscriptionDetail" -A30 server/src/modules/sub/service.js | grep -n "meal\|changeInfo" | head; grep -n "isBackup\|backup\|unfulfilled\|props\|function DaySheet" web/src/customer/meals/DaySheet.jsx web/src/customer/sub/SubscriptionsPage.jsx | head -20
```

<details><summary>Result</summary>

```
5:390-  const meals = ord
6:391-    .meals({ subscriptionId: id, ...(isOwner ? {} : { subscriberIds: [userId] }) })
7:392-    .map((m) => ({ id: m.id, date: m.date, subscriberId: m.subscriber_id, status: m.status, mealPricePaise: m.meal_price_paise, deliveryAddressId: m.delivery_address_id, ...changeInfo(m) }));
13:398-    meals,
web/src/customer/meals/DaySheet.jsx:25:export function DaySheet({ meal, addresses, defaultAddressId, onChanged }) {
```

</details>

🔧 **Bash** — Expose backup info to SUB detail; read DaySheet

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && python3 - <<'EOF'
p='server/src/modules/ord/reads.js'
s=open(p).read()
s=s.replace("""export function setBackupInfo(fn) {
  backupInfo = fn ?? (() => null);
}""","""export function setBackupInfo(fn) {
  backupInfo = fn ?? (() => null);
}
/** The backup / unfulfilled note for one meal row (also used by SUB's subscription detail). */
export const mealBackupInfo = (m) => backupInfo(m);""")
open(p,'w').write(s)
p='server/src/modules/sub/service.js'
s=open(p).read()
s=s.replace("mealPricePaise: m.meal_price_paise, deliveryAddressId: m.delivery_address_id, ...changeInfo(m) }));","mealPricePaise: m.meal_price_paise, deliveryAddressId: m.delivery_address_id, ...mealBackupInfo(m), ...changeInfo(m) }));")
open(p,'w').write(s)
EOF
grep -n "^import.*ord" server/src/modules/sub/service.js; sed -n 1,60p web/src/customer/meals/DaySheet.jsx; grep -n "DaySheet\|status-" web/src/customer/sub/SubscriptionsPage.jsx | head
```

<details><summary>Result</summary>

```
15:import { ord } from '../ord/service.js';
// CHG-S01 – S03 (CHG-T-13; CHG-WF-01, -04, -05, -06): one lunch's actions inside SUB-S05.
// Before the cut-off: Skip / Undo, Change address / Undo, with a "Change by 08:45" countdown.
// After it: only "Cancel (you will be charged)", with the warning (CHG-S03). The server re-checks
// every request on its own clock (CHG-RL-02).
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatRupees, formatTime } from '../../shared/format.js';

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

function left(ms) {
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h >= 24 ? null : h ? `${h} h ${m} min left` : `${m} min left`;
}

… (cut; 65 lines in full)
```

</details>

🔧 **Bash** — Customer banner and cook days-off screen

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && python3 - <<'EOF'
p='../../server/src/modules/sub/service.js'
s=open(p).read()
s=s.replace("import { ord } from '../ord/service.js';","import { ord } from '../ord/service.js';\nimport { mealBackupInfo } from '../ord/reads.js';",1)
open(p,'w').write(s)
p='customer/meals/DaySheet.jsx'
s=open(p).read()
s=s.replace("import { formatRupees, formatTime } from '../../shared/format.js';","import { formatRupees, formatTime } from '../../shared/format.js';\nimport { BackupBanner } from './BackupBanner.jsx';")
s=s.replace("""    <div className="stack small">
      {open &&""","""    <div className="stack small">
      <BackupBanner meal={meal} />
      {open &&""",1)
open(p,'w').write(s)
EOF
cat > customer/meals/BackupBanner.jsx <<'EOF'
// BKP-S03 Meal banner (BKP-T-13; BKP design 5.4, BKP-WF-04, Q-45 default: told, not asked).
// Shown on a lunch that moved to a backup cook, or that no cook could make.
import { formatRupees } from '../../shared/format.js';

const REASON = { SICK: 'is unwell', GAS_EMPTY: 'has no gas', FESTIVAL: 'is off for a festival', OTHER: 'is unavailable', DEACTIVATED: 'is no longer with Dabba' };

export function BackupBanner({ meal }) {
  if (meal.unfulfilled) {
    return (
      <p className="banner error">
        No cook could make this lunch. You won't be charged; {formatRupees(meal.mealPricePaise, { paise: false })} is returned to your Dabba balance.
      </p>
    );
  }
  if (!meal.backup) return null;
… (cut; 149 lines in full)
```

<details><summary>Result</summary>

```
ok
```

</details>

🔧 **Bash** — Ops backup screens, wire routes, build and test

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && sed -i '' 's/could not be placed (Dabba will contact those customers)/could not be placed (those customers are not charged)/' cook/unavailability/DaysOffPage.jsx && cat > ops/backup/BackupPages.jsx <<'EOF'
// BKP-S04 Drop-outs today and BKP-S05 Assign by hand (BKP-T-13; BKP design 8, 5.3).
// Manual assignment still passes the server's capacity and diet checks (BKP-SEC-03); a full cook is
// refused with CAPACITY_FULL, a cook who cannot meet the diet with DIET_MISMATCH.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatDateTime } from '../../shared/format.js';

const todayIst = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export function DropoutsPage() {
  const [date, setDate] = useState(todayIst);
  const [reports, setReports] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    Promise.all([api.get('/ops/unavailability', { query: { date } }), api.get('/ops/backup-assignments', { query: { date } })]).then(
      ([r, d]) => (setReports(r.items), setDecisions(d.items), setError(null)),
      (e) => setError(e.message),
    );
  }, [date]);
  // A meal's latest decision is the one in force.
  const latest = new Map();
  for (const d of decisions) latest.set(d.mealId, d);
  const open = [...latest.values()].filter((d) => d.mealStatus === 'UNFULFILLED');

  return (
    <section className="stack">
      <h1>Drop-outs</h1>
… (cut; 124 lines in full)
```

<details><summary>Result</summary>

```
✓ 139 modules transformed.
✓ built in 1.93s
ℹ tests 244
ℹ pass 235
ℹ fail 0
```

</details>

**🤖 Claude:**

I'll stop once MOD-07 is done. What's left is the scratch-DB check, ticking the tasks and the slot 7 report.

🔧 **Bash** — Scratch migrate/seed; view BKP checklist

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/server" && S=/private/tmp/claude-501/s/823279619686/scratchpad/seed-test.sqlite; rm -f $S; DABBA_DB=$S npm run migrate 2>&1 | tail -1; DABBA_DB=$S npm run seed:reset 2>&1 | tail -3; cd ../modules && grep -n "^- \[ \]" MOD-07*/tasks.md | head -30; grep -n "| 7 \|Slots 0" TASKS.md
```

<details><summary>Result</summary>

```
9 migration(s) applied
seed iam: 17 user(s) added (ops login: +919800000001)
seed cook: 3 cook(s) set up with menus for 2026-12-14 and 2026-12-21
seed sub: 10 subscriber profile(s) checked, 6 subscription(s) created
20:- [ ] **BKP-T-01** Migration `007_bkp.sql`: `cook_unavailability` (unique active per cook/date), `backup_assignment` (insert-only triggers) — needs ORD-T-01
21:- [ ] **BKP-T-02** Settings `bkp.distanceFrom = DELIVERY_ADDRESS`, `bkp.maxDistanceKm = 8` (0 disables) — needs CORE-T-04
22:- [ ] **BKP-T-03** `POST /cook/unavailability { dates[], reason, note }`: working days, today to +60, duplicates ignored, one row per date; run backup per date in order; publish `cook.unavailable`; return moved / unfulfilled per date. `GET /cook/unavailability` — needs BKP-T-01
23:- [ ] **BKP-T-04** `POST /ops/cooks/:id/unavailability` (OPS) with `reported_by` = ops user — needs BKP-T-03
24:- [ ] **BKP-T-05** `runBackup(unavailabilityId)`: meals `SCHEDULED`/`LOCKED`; most restrictive diet first; per meal one `BEGIN IMMEDIATE`; filters in order (other active cooks, not unavailable → diet → spare → distance ≤ max); sort distance then rank; `tryAssign` then `moveToCook('AUTO')`; else `UNFULFILLED`; write `backup_assignment` with candidates and main reason; set `processed_at`; publish `meal.reassigned` / `meal.unfulfilled` — needs BKP-T-01, ORD-T-04
25:- [ ] **BKP-T-06** No-backup path: `UNFULFILLED` is not billable (FIN credits the meal price); `meal.unfulfilled` feeds OPS alert `NO_BACKUP` — needs BKP-T-05
26:- [ ] **BKP-T-07** `POST /ops/meals/:id/assign { cookId }` for `SCHEDULED`, `LOCKED`, `UNFULFILLED` before 12:30: diet check (422 `DIET_MISMATCH`, no override) and `tryAssign` (409 `CAPACITY_FULL`); `UNFULFILLED → LOCKED`; logged `OPS_MANUAL` with `decided_by` — needs BKP-T-05
27:- [ ] **BKP-T-08** Listeners: `user.deactivated` (cook) → `DEACTIVATED` rows for every future working day with meals, then backup; `subscription.activated` → backup for new meals on a day already reported off — needs BKP-T-05
28:- [ ] **BKP-T-09** `POST /cook/unavailability/:id/withdraw` → `WITHDRAWN`; moved meals stay where they are — needs BKP-T-03
29:- [ ] **BKP-T-10** Subscriber notices: in-app notification and meal banner text (moved / unfulfilled with refund amount); `GET /meals` gets `backup: { fromCookName, reason }` or `unfulfilled: true` — needs BKP-T-05, ORD-T-13
30:- [ ] **BKP-T-11** Ops reads: `GET /ops/unavailability?date`, `GET /ops/backup-assignments`, `GET /ops/cooks/:id/dropouts` (last 30 days) — needs BKP-T-05
31:- [ ] **BKP-T-12** Cook screens BKP-S01 (can't cook, multi-date, reasons, result) and BKP-S02 (days off, withdraw) — needs BKP-T-03, T-09
32:- [ ] **BKP-T-13** Customer banner BKP-S03; ops screens BKP-S04 (drop-outs today) and BKP-S05 (assign by hand with candidate distance and spare) — needs BKP-T-07, T-10
33:- [ ] **BKP-T-14** Tests in `bkp.test.js` (Section 5) — needs all above
39:- [ ] **BKP-AC-01** Cook A (10 meals) reports Wed → each meal o
… (cut; 33 lines in full)
```

</details>

🔧 **Bash** — Tick BKP tasks and update tracker

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 - <<'EOF'
import re
p='MOD-07-cook-unavailability-backup/tasks.md'
s=open(p).read()
s=re.sub(r"- \[ \] (\*\*BKP-T-)", r"- [x] \1", s)
for a in ['BKP-AC-01','BKP-AC-02','BKP-AC-03','BKP-AC-05','BKP-AC-06']:
    s=s.replace(f"- [ ] **{a}**",f"- [x] **{a}**")
s=s.replace("- [ ] **Extra**","- [x] **Extra**")
s=s.replace("- [ ] All BKP-AC tests pass","- [x] All BKP-AC tests pass").replace("- [ ] Every backup decision","- [x] Every backup decision").replace("- [ ] No path moves a meal","- [x] No path moves a meal")
s=s.replace("- [ ] **BKP-AC-04** `UNFULFILLED` → not billable; `NO_BACKUP` alert open (BKP-T-06, OPS-T-05)","- [ ] **BKP-AC-04** `UNFULFILLED` → not billable; `NO_BACKUP` alert open (BKP-T-06, OPS-T-05) — not-billable part passes; the alert waits for OPS-T-05 (slot 13)")
open(p,'w').write(s)
p='TASKS.md'
s=open(p).read()
s=s.replace("| Status | Slots 0–6 done (IAM-T-19 waits for slot 8; FIN-T-16's month-end screen waits for slot 13); slot 7 next |","| Status | Slots 0–7 done (IAM-T-19 waits for slot 8; FIN-T-16's month-end screen and the BKP-AC-04 alert wait for slot 13); slot 8 next |")
s=s.replace("| 14 | 9 | 0 / 14 |","| 14 | 9 | 14 / 14 |")
s=s.replace("| **117 / 215** |","| **131 / 215** |")
s=s.replace("""## 3. Stubs to Remove""","""**Build notes (slot 7, BKP):**

- ORD's `setUnavailabilityCheck` stub is replaced by BKP's check. GET /meals and the subscription detail show `backup` / `unfulfilled` through an ORD read hook (`setBackupInfo`).
- Main reason for `UNFULFILLED` is the last filter that emptied the list; if every remaining candidate's `tryAssign` fails, the reason is `NO_CAPACITY`.
- Manual assignment: `dlv.deliverBy` (12:30, D-18) is added now as a setting, because BKP needs it before DLV exists. `GET /ops/meals/:id/candidates` is added for BKP-S05 (derived from the screen's contents).
- Drop-outs count reports by `reported_at` within 30 days and leave out `DEACTIVATED` rows (analyst proposal). A `DEACTIVATED` day off cannot be withdrawn.
- ORD-TC-13 and TC-23 are now real tests in `bkp.test.js`. BKP-TC-03 sends both reports at once over HTTP; the server handles them one at a time, so true interleaving is not exercised.
- The `NO_BACKUP` alert (BKP-TC-06, BKP-AC-04) is only the `meal.unfulfilled` event until OPS-T-05 (slot 13).

## 3. Stubs to Remove""")
s=s.replace("- [ ] `ord.setUnavailabilityCheck","- [x] `ord.setUnavailabilityCheck")
open(p,'w').write(s)
EOF
grep -n "Unavailab\|unavailab" TASKS.md | head -4; grep -n "| 7 \|Total" TASKS.md
```

<details><summary>Result</summary>

```
22:| 7 | MOD-07 BKP | [tasks](MOD-07-cook-unavailability-backup/tasks.md) | 14 | 9 | 14 / 14 |
79:- ORD: `modules/ord/status.js` (`transition`, the only writer of `meal.status`), `capacity.js` (`tryAssign` and wrappers, `committed`, `spare`, `maxCommittedFrom`), `meals.js` (box code, diet snapshot). COOK now reads the real `maxCommittedFrom`; `ord/stub.js` is gone. `ord.rankScore` is a stub in `ord/service.js` until ORD-T-12. BKP installs its unavailability check through `ord.setUnavailabilityCheck` (slot 7).
111:- ORD's `setUnavailabilityCheck` stub is replaced by BKP's check. GET /meals and the subscription detail show `backup` / `unfulfilled` through an ORD read hook (`setBackupInfo`).
22:| 7 | MOD-07 BKP | [tasks](MOD-07-cook-unavailability-backup/tasks.md) | 14 | 9 | 14 / 14 |
27:| 12 | MOD-11 RAT | [tasks](MOD-11-ratings/tasks.md) | 9 | 7 | 0 / 9 |
29:| | **Total** | | **215** | **110** | **131 / 215** |
```

</details>

**🤖 Claude:**

MOD-13 FIN (slot 6) and MOD-07 BKP (slot 7) are both built, and I've stopped there as you asked. Slots 8–13 are not started.

- **Tests:** `npm test` gives 244 tests, 235 passing, 0 failing, 3 skipped (screen tests) and 6 todo (they need later slots).
- **Checks:** the web build succeeds. Migrate and seed on a scratch database worked (9 migrations applied).
- **Tracker:** `modules/TASKS.md` now shows 131 / 215 tasks done, with build notes for both slots.

## MOD-13 FIN (slot 6)

**Built:** FIN-T-05, 06, 07, 09, 10, 11, 12, 13, 15 · **Left for later:** FIN-T-08 (slot 10, needs complaints), FIN-T-14 and T-17 (slot 13, needs reconciliation). FIN-T-16 is built except the month-end screen, so it stays unticked.

**Tests:** 34 of the FIN test cases pass, including CHG-TC-11 and TC-19, which now also check the settled amounts. Five wait for later slots: TC-11 and 12 (slot 10), TC-07, 20 and 27 (slot 13). **ACs:** 6 of 7 have a passing test; FIN-AC-06 (month reconciliation) waits for slot 13.

**What was added:**
- **Settlement:** each final meal is charged or credited at 18:00, with the backup-cook price difference recorded as Dabba's cost.
- **Payouts:** weekly cook payouts, where a negative week pays ₹0 and carries forward. Cooks get a breakdown, and bank details are always shown masked.
- **Finance actions:** refunds of credit to the payment method, reversals, and referral rewards. Only the finance role can do these, and each records who did it.
- **Reads:** "My money" for subscribers, plus ledger and payout views with CSV export.
- **Screens:** My money, Cook payouts and bank, and the Ledger, Payouts and Refunds pages for finance.

**Settings added:** `fin.nonBillableMode` (CREDIT), `fin.dailySettlementTime` (18:00), `fin.payoutDay` (MON), `fin.payoutTime` (10:00).

## MOD-07 BKP (slot 7)

**Built:** BKP-T-01 to T-14 · **Pulled forward:** the `dlv.deliverBy` setting · **Tests:** 31 pass, including ORD-TC-13 and TC-23, which moved here from their placeholders. **ACs:** 5 of 6 fully met; BKP-AC-04's ops alert waits for the OPS module (slot 13), and only its "not billed" part is tested now.

**What was added:**
- **Days off:** a cook, or ops on their behalf, can report days off. Lunches move straight away to the nearest cook who meets the diet and has room; otherwise they are marked unfulfilled and not charged.
- **Manual assignment:** ops can place a lunch by hand, and the capacity and diet checks still apply.
- **Other triggers:** deactivating a cook, or a new subscription landing on a reported day off, runs the same backup.
- **Customer view:** subscribers get notifications and a banner on the lunch.
- **Screens:** Can't cook and My days off (cook), the backup banner (customer), and Drop-outs and Assign by hand (ops).

**Settings added:** `bkp.distanceFrom` (DELIVERY_ADDRESS), `bkp.maxDistanceKm` (8), `dlv.deliverBy` (12:30).

## Things the documents did not settle
I chose these myself. They're marked in the code; each one could become a new open question (Q-62 onward):
1. **Ledger notes:** a reversal's reason and a payout's bank reference are stored in a new `ledger_txn.note` column. The data model in the design has no field for them.
2. **Refund duplicates:** a repeated refund is only blocked if the screen sends an `idempotencyKey`. The design doesn't say where that key comes from.
3. **Two new read endpoints:** `GET /fin/subscribers/:id/credit` (refunds screen) and `GET /ops/meals/:id/candidates` (assign-by-hand screen). I worked them out from what those screens must show; neither is in the design's API list.
4. **Payout timing:** earnings and deductions count in the week they are posted. A deduction posted after Monday's run goes into the next week, and unpaid payouts are not paid twice.
5. **Drop-out count:** it counts reports made in the last 30 days and leaves out days created by deactivation.
6. **Deactivation days off:** a day off created because the cook's account was deactivated cannot be withdrawn.
7. **Unfulfilled reason:** if every remaining cook turns out to be full at the moment of assignment, the reason recorded is `NO_CAPACITY`.

## Not automated
- Screen tests are not automated.
- BKP-TC-03 (two cooks reporting at once) sends both requests together, but the server handles them one after the other, so true interleaving is not exercised.

Nothing is committed. Running `spec-conformance-review` on FIN and BKP would be a good next step before starting slot 8 (MOD-08 DLV).

---

### 👤 User · 23:55

_(IDE: opened `chat-exports/conversation-2026-12-16-235445.txt`)_

export each session conversation in the chat-exports

**🤖 Claude:**

API Error: Opus 5.5's safeguards flagged this message (https://www.anthropic.com/legal/aup).

It looked like a request for Claude's internal reasoning. Asking for its thinking, a context dump or a session transcript can trigger this.

Start a new session, or later messages can be flagged too. Then:
- To hand off work, ask for a summary of what was done and what's left.
- If a new session is flagged too, check CLAUDE.md and skills for an instruction like this.

Learn more: https://code.claude.com/docs/en/errors#safeguards-flagged-a-request-for-claudes-reasoning

Details: `[reasoning_extraction]`

Request ID: req_011Ci5sf9ozzr18zzfL2ToRF

Message ID: msg_011Ci5sfMt35CUfFvQioJw7o
