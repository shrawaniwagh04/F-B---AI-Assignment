# Session 08 — Module-by-module spec plan and tasks

**About:** Checked each plan against its spec and added a tick-box `tasks.md` per module plus the progress tracker `modules/TASKS.md`.

| | |
|---|---|
| Date (IST) | 2026-12-16 21:51 → 2026-12-16 21:53 (0h 01m) |
| Session ID | `6e773160-5250-421b-963c-a107783215e5` |
| Git branch | main |
| User messages | 1 |
| Tool calls | 11 (Bash 10, Write 1) |

<details><summary>Files written or edited (1)</summary>

- `/private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 21:51

_(IDE: opened `.claude/skills/code-quality-review/SKILL.md`)_

do through the each module based on the spec create an plan and task-list for each module

🔧 **Bash** — List module docs and read memory files

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && ls -R modules | head -80 && wc -l modules/*.md modules/*/*.md && cat /Users/coditas/.claude/projects/-Users-coditas-Desktop-AI-Assignment/memory/*.md
```

<details><summary>Result</summary>

```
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
MOD-12-ops-alerts
MOD-13-payments-payouts-reconciliation
MODULES.md
PLAN.md

modules/MOD-01-identity-accounts:
design.md
plan.md
spec.md

modules/MOD-02-cook-profile-menu:
design.md
plan.md
… (cut; 175 lines in full)
```

</details>

**🤖 Claude:**

Every module already has a `plan.md`. Let me check what they contain before deciding what's missing.

🔧 **Bash** — Read MOD-01 plan, shared plan, and plan headings

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && cat MOD-01-identity-accounts/plan.md && echo ===== && cat PLAN.md && echo ==== && for f in MOD-*/plan.md; do echo "--- $f"; grep -n '^#' $f; done; git log --oneline -3 -- . ; ls -la MOD-01-identity-accounts
```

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

… (cut; 357 lines in full)
```

</details>

**🤖 Claude:**

All 13 modules already have a `plan.md` with a task table (written earlier today). Before adding anything, I'll check each plan against its spec to see whether every spec item is covered.

🔧 **Bash** — Find spec IDs not referenced in each plan

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && for d in MOD-*/; do code=$(grep -oE '[A-Z]{2,4}-(WF|RL|EC|AC|SEC)-[0-9]+' $d/spec.md | head -1 | cut -d- -f1); ids=$(grep -oE "$code-(WF|RL|EC|AC|SEC)-[0-9]+" $d/spec.md | sort -u); n=$(echo "$ids"|wc -l); miss=""; for i in $ids; do grep -q "$i" $d/plan.md || miss="$miss $i"; done; echo "$d ($code, $n ids) missing in plan:$miss"; done
```

<details><summary>Result</summary>

```
MOD-01-identity-accounts/ (IAM,       23 ids) missing in plan:
MOD-02-cook-profile-menu/ (COOK,       21 ids) missing in plan:
MOD-03-discovery-subscription/ (SUB,       29 ids) missing in plan:
MOD-04-trial-referral/ (PRM,       20 ids) missing in plan:
MOD-05-subscription-changes/ (CHG,       28 ids) missing in plan:
MOD-06-daily-orders-capacity/ (ORD,       24 ids) missing in plan:
MOD-07-cook-unavailability-backup/ (BKP,       24 ids) missing in plan:
MOD-08-delivery-rider/ (DLV,       29 ids) missing in plan:
MOD-09-steel-box-tracking/ (BOX,       19 ids) missing in plan:
MOD-10-service-failures-compensation/ (CMP,       27 ids) missing in plan:
MOD-11-ratings/ (RAT,       17 ids) missing in plan:
MOD-12-ops-alerts/ (OPS,       18 ids) missing in plan:
MOD-13-payments-payouts-reconciliation/ (SUB,        1 ids) missing in plan: SUB-WF-04
```

</details>

🔧 **Bash** — Check FIN coverage and count tasks per plan

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && d=MOD-13-payments-payouts-reconciliation; ids=$(grep -oE "FIN-(WF|RL|EC|AC|SEC)-[0-9]+" $d/spec.md | sort -u); echo "$ids"|wc -l; for i in $ids; do grep -q "$i" $d/plan.md || echo "missing $i"; done; for d in MOD-*/; do t=$(grep -oE '^\| [A-Z]+-T-[0-9]+' $d/plan.md | sort -u | wc -l); echo "$d tasks=$t"; done; grep -rn "TODO\|TBD" MOD-*/plan.md | head
```

<details><summary>Result</summary>

```
      32
MOD-01-identity-accounts/ tasks=      23
MOD-02-cook-profile-menu/ tasks=      20
MOD-03-discovery-subscription/ tasks=      20
MOD-04-trial-referral/ tasks=      12
MOD-05-subscription-changes/ tasks=      17
MOD-06-daily-orders-capacity/ tasks=      19
MOD-07-cook-unavailability-backup/ tasks=      15
MOD-08-delivery-rider/ tasks=      23
MOD-09-steel-box-tracking/ tasks=      12
MOD-10-service-failures-compensation/ tasks=      15
MOD-11-ratings/ tasks=       9
MOD-12-ops-alerts/ tasks=      15
MOD-13-payments-payouts-reconciliation/ tasks=      18
```

</details>

🔧 **Bash** — Read MOD-08 plan and check table headers

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && sed -n 28,111p MOD-08-delivery-rider/plan.md; for d in MOD-*/; do sed -n '/^## 4/,/^## 5/p' $d/plan.md | grep -m1 '^| ID'; sed -n '/^## 5/,/^## 6/p' $d/plan.md | grep -m1 '^| AC'; done | sort | uniq -c
```

<details><summary>Result</summary>

```
## 3. Build Order

1. Schema → 2. Runs and download → 3. Server action processing → 4. Phone queue and sync worker → 5. Rider screens → 6. Jobs and alerts → 7. Ops screens.

## 4. Tasks

### 4.1 Server

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| DLV-T-01 | Migration `008_dlv.sql`: `rider_kitchen`, `delivery_run`, `run_kitchen`, `rider_action` (TEXT UUID key, insert-only triggers), `rider_device_status` | `server/migrations/008_dlv.sql` | design 4 | ORD-T-01 |
| DLV-T-02 | Settings `dlv.deliverBy = 12:30`, `dlv.lateGraceMinutes = 15`, `dlv.readyByTime = 11:45`, `dlv.riderCheckInBy = 11:00`, `dlv.syncStaleMinutes = 30`, `dlv.receptionProof = ["NAME"]` | `server/seed/settings.js` | D-17, D-18, Q-22, Q-23 defaults | CORE-T-04 |
| DLV-T-03 | Ops kitchen → rider list: `PUT /ops/rider-kitchens`; per-day override `PUT /ops/runs/:date/kitchens` (bumps both runs' `version`) | `modules/dlv/routes.js`, `runs.js` | Q-20 default | DLV-T-01 |
| DLV-T-04 | Job `buildRuns` (06:00, and on demand): today's `delivery_run` and `run_kitchen` per rider | `modules/dlv/jobs.js` | DLV-WF-01 | DLV-T-03, CORE-T-07 |
| DLV-T-05 | Run membership = today's meals whose current `cook_id` is on the run, status `LOCKED` to `FAILED`; listener on `meal.statusChanged` / `meal.reassigned` bumps affected run `version` | `runs.js` | design 5.1 | DLV-T-04 |
| DLV-T-06 | `GET /rider/run/today` with `If-None-Match` (304 when unchanged): kitchens and drops (name, phone, address, drop note, reception flag, boxes); drops ordered nearest-neighbour; caller's run only | `routes.js` | DLV-WF-01 step 2, DLV-SEC-01, Q-57 default | DLV-T-05 |
| DLV-T-07 | `POST /rider/actions/batch`: per action its own `BEGIN IMMEDIATE`; stored `id` → same result with `duplicate: true`; run ownership and meal-on-run checks; apply per type (design 5.5 table) through `ord.transition` incl. `MISSING_PICKUP` path; reception drop needs `receptionistName`; reject `CANCELLED_LATE`/`UNFULFILLED`/moved meals with a reason and publish `rider.actionRejected` | `modules/dlv/actions.js` | DLV-WF-02 – 05, DLV-RL-04, -05, DLV-EC-03, -04, Q-46 default, DLV-SEC-03 | DLV-T-05, ORD-T-02 |
| DLV-T-08 | Time checks into `time_flags` (`FUTURE`, `BEFORE_PICKUP`, `WRONG_DAY`, `LARGE_SKEW`), never refusing; `server_time = now` always stored | `actions.js` | DLV-SEC-04, D-21 | DLV-T-07 |
| DLV-T-09 | After commit: `meal.statusChanged`; `delivery.late` when `delivered_at` > date 12:45 (with `minutesLate`); `FAILED` triggers CMP `MISSING` incident; reception drop sends the subscriber "at reception, left with <name> at <time>" | `actions.js` | DLV-WF-03, -04, DLV-AC-05, -07, FR-42 | DLV-T-07 |
| DLV-T-10 | `PUT /rider/actions/:id/photo` (JPEG/PNG ≤ 5 MB, served to ops and the meal's subscriber only); `POST /rider/heartbeat` updates `rider_device_status` | `routes.js` | DLV-SEC-05, Q-22 default | CORE-T-12 |
| DLV-T-11 | Jobs: `riderCheckIn` (11:00, run `NOT_STARTED` with meals → `RIDER_NOT_CHECKED_IN`), `lateSweep` (eve
… (cut; 86 lines in full)
```

</details>

**🤖 Claude:**

Tables are consistent across all 13 plans. I'll generate the checklists with a script so they stay exactly in sync with the plans.

🔧 **Bash** — Check for escaped pipes and slot notes in plans

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && grep -c '\\|' MOD-*/plan.md PLAN.md | grep -v ':0'; grep -n 'pulled\|Pulled\|slot' MOD-*/plan.md | head -20
```

<details><summary>Result</summary>

```
MOD-03-discovery-subscription/plan.md:23:| **ORD-T-01 to ORD-T-06** (pulled forward) | `meal` table, `transition`, `tryAssign`, `holdMeal`, `confirmHeld`, `releaseHeld`, `spare`, diet snapshots |
MOD-03-discovery-subscription/plan.md:24:| **FIN-T-01 to FIN-T-04** (pulled forward) | Ledger core, mock gateway, `fin.createPayment`, signed webhook, `fin.creditBalance` |
MOD-03-discovery-subscription/plan.md:65:| SUB-AC-06 | 10 parallel subscribes for the last slot → exactly 1 subscription with meals | SUB-T-07 |
MOD-04-trial-referral/plan.md:18:**Split build:** PRM-T-01 (the migration) is pulled forward into the SUB slot, because `meal.trial_id` references `trial`. The rest is built in this module's normal slot (after CMP).
MOD-04-trial-referral/plan.md:38:| PRM-T-01 | Migration `004_prm.sql`: `trial`, `trial_identity`, `trial_refusal`, `referral_code`, `referral` (built in the SUB slot) | `server/migrations/004_prm.sql` | design 4 | SUB-T-01 |
MOD-05-subscription-changes/plan.md:62:| extra | Undo skip after the slot filled → 409 `CAPACITY_FULL` | CHG-T-06 |
MOD-06-daily-orders-capacity/plan.md:18:**Split build:** ORD-T-01 to ORD-T-06 are built **with MOD-03** (SUB needs them to hold meals). The rest is built in this module's normal slot.
MOD-06-daily-orders-capacity/plan.md:25:| MOD-03 SUB tables, PRM `trial` table | Foreign keys from `meal`: migrations 003 and 004 must exist before 005, so PRM-T-01 is pulled forward into the SUB slot |
MOD-06-daily-orders-capacity/plan.md:31:1. Schema → 2. Status machine → 3. Capacity check and wrappers → 4. Diet snapshots (end of SUB slot) → 5. Lock job → 6. Cook list and ready → 7. Ranking → 8. Read APIs → 9. Screens.
MOD-06-daily-orders-capacity/plan.md:62:| ORD-AC-03 | 10 parallel `tryAssign` for the last slot on separate connections → exactly 1 meal | ORD-T-03 |
MOD-06-daily-orders-capacity/plan.md:89:- All ORD-AC tests pass, including the parallel last-slot test.
MOD-13-payments-payouts-reconciliation/plan.md:18:**Split build:** FIN-T-01 to FIN-T-04 are built **with MOD-03** (SUB needs payment and credit balance). The rest is built in this module's normal slot (after ORD).
MOD-13-payments-payouts-reconciliation/plan.md:38:| FIN-T-01 | Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot): `payment`, `payment_event`, `refund`, `ledger_txn`, `ledger_line`, `payout`, `cook_bank`, `rider_liability`; insert-only triggers on ledger and `payment_event` | `server/migrations/013_fin.sql` | design 4, FIN-RL-05, FIN-SEC-06 | SUB-T-01 |
```

</details>

🔧 **Write** `/private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py` (147 lines)

<details><summary>Result</summary>

```
File created successfully at: /private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py (file state is current in your context — no need to Read it back)
```

</details>

🔧 **Bash** — Generate task lists and review output

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 -I /private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py . && cat MOD-08-delivery-rider/tasks.md | head -60 && cat TASKS.md
```

<details><summary>Result</summary>

```
13 module lists, 215 tasks, 110 tests
# MOD-08 DLV — Delivery & Rider (offline-first): Task List

| Field | Value |
|---|---|
| Module | MOD-08 · Code `DLV` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 8 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 21 build tasks · 10 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. Runs and download → 3. Server action processing → 4. Phone queue and sync worker → 5. Rider screens → 6. Jobs and alerts → 7. Ops screens.

## 2. Tasks

### 4.1 Server

- [ ] **DLV-T-01** Migration `008_dlv.sql`: `rider_kitchen`, `delivery_run`, `run_kitchen`, `rider_action` (TEXT UUID key, insert-only triggers), `rider_device_status` — needs ORD-T-01
- [ ] **DLV-T-02** Settings `dlv.deliverBy = 12:30`, `dlv.lateGraceMinutes = 15`, `dlv.readyByTime = 11:45`, `dlv.riderCheckInBy = 11:00`, `dlv.syncStaleMinutes = 30`, `dlv.receptionProof = ["NAME"]` — needs CORE-T-04
- [ ] **DLV-T-03** Ops kitchen → rider list: `PUT /ops/rider-kitchens`; per-day override `PUT /ops/runs/:date/kitchens` (bumps both runs' `version`) — needs DLV-T-01
… (cut; 119 lines in full)
```

</details>

**🤖 Claude:**

Totals match `PLAN.md` (215 tasks). Two small formatting fixes: drop the plan's "4.1" numbering from the subheadings, and the double brackets in the stub lines.

🔧 **Bash** — Fix formatting, regenerate, spot-check MOD-03

```bash
cd /private/tmp/claude-501/s/818979786531/scratchpad && python3 - <<'EOF'
p='gen_tasks.py'; s=open(p).read()
s=s.replace('L += [f"### {head}", ""]','L += [f"### {re.sub(r\'^[0-9.]+ \', \'\', head)}", ""]')
s=s.replace('L.append(f"- [ ] {x[0]} (used by {x[1]}; removed by {x[3]})")','L.append(f"- [ ] {x[0]}. Used by {x[1]}; removed by {x[3]}.")')
open(p,'w').write(s)
EOF
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 -I /private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py . && sed -n '/## 1. Build/,$p' MOD-03-discovery-subscription/tasks.md | sed -n '1,8p;/Pulled/,$p'; grep -n '^###' MOD-08-delivery-rider/tasks.md; tail -4 TASKS.md; grep -L 'Done When' MOD-*/tasks.md
```

<details><summary>Result</summary>

```
13 module lists, 215 tasks, 110 tests
## 1. Build Order

1. Schema → 2. Addresses and diet → 3. Search and quote → 4. Subscribe with hold → 5. Activation, failure, expiry → 6. Groups → 7. Month end, renew, ops end → 8. Screens.

## 2. Tasks

- [ ] **SUB-T-01** Migration `003_sub.sql`: `saved_address`, `dietary_need`, `dietary_note`, `subscription`, `subscription_member`, `subscription_purchase`, `group_invite` — needs COOK-T-01
- [ ] **SUB-T-02** Settings `sub.searchRadiusKm = 5`, `sub.paymentHoldMinutes = 15`, `sub.renewOfferFromDay = 25` — needs CORE-T-04
### Pulled forward into this slot

Built now because this module calls them. They are ticked in their own module's list.

- FIN-T-01 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot)
- FIN-T-02 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Ledger core
- FIN-T-03 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): `PaymentGateway` interface (`createOrder`, `verifyWebhook`, `refund`) and `MockGateway` with a Pay / Fail page sending HMAC-signed callbacks; setting `fin.gateway = "MOCK"`
- FIN-T-04 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (amount recomputed from the purchase); `POST /payments/webhook/
- ORD-T-01 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Migration `005_ord.sql`
- ORD-T-02 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): `ord.transition(mealId, to, { actorId, source, note })`
- ORD-T-03 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): `tryAssign(tx, cookId, date, opts)`
- ORD-T-04 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Wrappers over `tryAssign`
- ORD-T-05 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Read helpers `committed`, `spare`, `maxCommittedFrom`; replace the COOK stub so COOK-AC-03 uses real meals
- ORD-T-06 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Meal creation details
- PRM-T-01 ([PRM tasks](../MOD-04-trial-referral/tasks.md)): Migration `004_prm.sql`

… (cut; 54 lines in full)
```

</details>

**🤖 Claude:**

One label got cut at a colon inside a URL path (`webhook/`). Fixing the short-label logic:

🔧 **Bash** — Fix short labels and regenerate lists

```bash
cd /private/tmp/claude-501/s/818979786531/scratchpad && python3 - <<'EOF'
p='gen_tasks.py'; s=open(p).read()
old="{task.split(':')[0]}"
assert old in s
s=s.replace(old,"{short(task)}")
s=s.replace("mods = []","def short(t):\n    t = t.split(': ')[0]\n    return t if len(t) <= 90 else t[:t.rfind(';', 0, 90)] if ';' in t[:90] else t[:87] + '…'\n\n\nmods = []",1)
open(p,'w').write(s)
EOF
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/modules" && python3 -I /private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py . && grep -h -A12 '^### Pulled' MOD-*/tasks.md | grep '^- '
```

<details><summary>Result</summary>

```
13 module lists, 215 tasks, 110 tests
- FIN-T-01 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Migration `013_fin.sql` (run before ORD meals are settled; created in the SUB slot)
- FIN-T-02 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Ledger core
- FIN-T-03 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): `PaymentGateway` interface (`createOrder`, `verifyWebhook`, `refund`) and `MockGateway`…
- FIN-T-04 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): `fin.createPayment({ purchaseId, amountPaise, idempotencyKey })` (amount recomputed fro…
- ORD-T-01 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Migration `005_ord.sql`
- ORD-T-02 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): `ord.transition(mealId, to, { actorId, source, note })`
- ORD-T-03 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): `tryAssign(tx, cookId, date, opts)`
- ORD-T-04 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Wrappers over `tryAssign`
- ORD-T-05 ([ORD tasks](../MOD-06-daily-orders-capacity/tasks.md)): Read helpers `committed`, `spare`, `maxCommittedFrom`
- IAM-T-19 ([IAM tasks](../MOD-01-identity-accounts/tasks.md)): Screen IAM-S07
- [ ] **DLV-AC-01** Playwright offline: tap Delivered → chip "Saved on phone" within 200 ms (DLV-T-15, T-18)
- [ ] **DLV-AC-02** Network back → "Recorded" with no tap; meal `DELIVERED` on server (DLV-T-16)
- [ ] **DLV-AC-03** Offline: 3 actions, reload → still `SAVED_ON_PHONE`, then sync (DLV-T-14)
- FIN-T-08 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Incident money
- [ ] **CMP-AC-01** Rider `FAILED` → `MISSING` incident, `opened_by_type = SYSTEM` (CMP-T-04)
- [ ] **CMP-AC-02** Subscriber reports WRONG with photo → incident with photo (CMP-T-05)
- [ ] **CMP-AC-03** Timeline lists ready, arrived, pickup, delivery with device and server times (CMP-T-06)
- FIN-T-14 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Reconciliation R-0 to R-8 (`GET /fin/reconciliation?month`), each failure listing its t…
- FIN-T-17 ([FIN tasks](../MOD-13-payments-payouts-reconciliation/tasks.md)): Tests in `fin.test.js` (Section 5), including the seeded month for FIN-AC-06
- [ ] **OPS-AC-01** Meal → `UNFULFILLED` → open `NO_BACKUP` alert; an SSE client receives it (OPS-T-04, T-05)
- [ ] **OPS-AC-02** Ack, assign, resolve without note → 400; with note → `RESOLVED` with `resolved_by` (OPS-T-07)
```

</details>

**🤖 Claude:**

Lists look right. Last step: point the docs at the new files.

🔧 **Bash** — Mention tasks.md in CLAUDE.md and PLAN.md

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1" && python3 - <<'EOF'
p='CLAUDE.md'; s=open(p).read()
old="4. `modules/MOD-nn-<name>/spec.md`, `design.md` and `plan.md` (all 13 written). Tests go in the same folder."
assert old in s
s=s.replace(old,"4. `modules/MOD-nn-<name>/spec.md`, `design.md`, `plan.md` and `tasks.md` (all 13 written). `tasks.md` is the tick-box checklist made from `plan.md` (same task IDs); change the plan first, then the list. Tests go in the same folder.")
old2="5. [modules/PLAN.md](modules/PLAN.md): shared build plan"
s=s.replace(old2,"5. [modules/PLAN.md](modules/PLAN.md) and [modules/TASKS.md](modules/TASKS.md) (progress tracker and core checklist): shared build plan")
open(p,'w').write(s)
p='modules/PLAN.md'; s=open(p).read()
old="Each module has its own `plan.md` with its tasks."
assert old in s
s=s.replace(old,"Each module has its own `plan.md` with its tasks, and a `tasks.md` checklist of the same tasks to tick off while building ([`TASKS.md`](TASKS.md) tracks progress across modules).")
open(p,'w').write(s)
EOF
grep -n 'tasks.md\|TASKS' CLAUDE.md modules/PLAN.md
```

<details><summary>Result</summary>

```
CLAUDE.md:16:4. `modules/MOD-nn-<name>/spec.md`, `design.md`, `plan.md` and `tasks.md` (all 13 written). `tasks.md` is the tick-box checklist made from `plan.md` (same task IDs); change the plan first, then the list. Tests go in the same folder.
CLAUDE.md:17:5. [modules/PLAN.md](modules/PLAN.md) and [modules/TASKS.md](modules/TASKS.md) (progress tracker and core checklist): shared build plan: core foundation tasks `CORE-T-01`–`CORE-T-15`, build slots (including tasks pulled forward from later modules), migration file order, temporary stubs, test approach.
modules/PLAN.md:10:Each module has its own `plan.md` with its tasks, and a `tasks.md` checklist of the same tasks to tick off while building ([`TASKS.md`](TASKS.md) tracks progress across modules). This file holds what they share: the core foundation tasks (`CORE-T-nn`), the build order, the tasks pulled forward from later modules, migration order, temporary stubs and the test approach.
```

</details>

**🤖 Claude:**

Each of the 13 modules already had a build plan (`plan.md`), so I didn't rewrite those. I checked each plan against its spec and added a tick-box task list for every module, plus one file that tracks progress across all of them.

**What the check found:** every workflow, rule, edge case, acceptance criterion and security item in all 13 specs appears in its module's plan. No gaps, so no plan needed changing.

**What I added:**
- **A `tasks.md` in each module folder**, for example [modules/MOD-08-delivery-rider/tasks.md](modules/MOD-08-delivery-rider/tasks.md). Each one has:
  - the module's build order;
  - every build task as a checkbox, with the same ID as in the plan and the tasks it depends on;
  - a note on tasks that get built in another module's turn (for example, ORD-T-01 to T-06 are built alongside MOD-03), and a list of tasks from other modules that get built early during this module's turn;
  - one checkbox per acceptance test;
  - a "Done when" checklist.
- **[modules/TASKS.md](modules/TASKS.md)**, the overall tracker. It has:
  - a progress table in build order, from Core through MOD-12;
  - a checklist for the 15 shared foundation tasks;
  - the four temporary stubs that must be removed before the product counts as done.

The totals match the shared build plan: 215 build tasks and 110 tests (each spec acceptance criterion plus the extra tests the plans list).

**Smaller edits:** I added a line about the new files to [CLAUDE.md](CLAUDE.md) and to [modules/PLAN.md](modules/PLAN.md). The rule written there is to change `plan.md` first, then the task list. I generated the lists with a script so they copy the plans exactly. The script is at `/private/tmp/claude-501/s/818979786531/scratchpad/gen_tasks.py`, a temporary folder that can be cleared. If you'd rather regenerate the lists after editing a plan than update them by hand, I can move the script into the project.
