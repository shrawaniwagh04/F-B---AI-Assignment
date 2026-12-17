# Session 04 — CLAUDE.md codebase documentation

**About:** Ran `/init` to create `CLAUDE.md`: document hierarchy, editing rules and the warning not to mix Dabba with the Interview Tracking System.

| | |
|---|---|
| Date (IST) | 2026-12-16 14:46 → 2026-12-16 14:46 (0h 00m) |
| Session ID | `44ff6007-fc94-416c-ba33-51031e410343` |
| Git branch | main |
| User messages | 1 |
| Tool calls | 6 (Bash 5, Write 1) |

<details><summary>Files written or edited (1)</summary>

- `CLAUDE.md`

</details>

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 14:46

`/init`

🔧 **Bash** — List repo contents and tracked files

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; ls -la; cat CLAUDE.md README.md 2>/dev/null | head -100; ls .cursor .cursorrules .github 2>/dev/null; git ls-files | grep -v node_modules | head -100
```

<details><summary>Result</summary>

```
total 48
drwxr-xr-x@  4 shrawaniwagh  staff    128 Dec 16 14:23 .
drwxr-xr-x@ 12 shrawaniwagh  staff    384 Dec 16 14:01 ..
drwxr-xr-x@ 17 shrawaniwagh  staff    544 Dec 16 14:37 modules
-rw-r--r--@  1 shrawaniwagh  staff  23112 Dec 16 14:23 requirement.md
```

</details>

🔧 **Bash** — Inspect repo root and modules folder

```bash
cd "/Users/coditas/Desktop/AI Assignment"; git rev-parse --show-toplevel; git ls-files | grep -v node_modules | head -150; ls; ls "Assignment 1/modules"; head -60 "Assignment 1/requirement.md"
```

<details><summary>Result</summary>

```
/Users/coditas/Desktop/AI Assignment
.gitignore
README.md
package.json
requirement.md
server/package-lock.json
server/package.json
server/src/app.js
server/src/config.js
server/src/db.js
server/src/errors.js
server/src/index.js
server/src/jobs.js
server/src/notifications.js
server/src/seed.js
server/src/services.js
server/src/time.js
server/test/flow.test.js
specifications/00-module-index-and-conventions.md
specifications/AI-INTEGRATION-DESIGN.md
specifications/API-CONTRACTS.md
specifications/ARCHITECTURE.md
specifications/DATABASE-SCHEMA.md
specifications/IMPLEMENTATION-PLAN.md
specifications/MOD-01-authentication-user-management.md
… (cut; 141 lines in full)
```

</details>

🔧 **Bash** — List all files and headings in Assignment 1

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; find . -type f | sort; wc -l requirement.md modules/*.md; head -80 modules/MODULES.md; grep -n '^#' requirement.md
```

<details><summary>Result</summary>

```
./modules/DESIGN.md
./modules/MOD-01-identity-accounts/design.md
./modules/MOD-01-identity-accounts/spec.md
./modules/MOD-02-cook-profile-menu/design.md
./modules/MOD-02-cook-profile-menu/spec.md
./modules/MOD-03-discovery-subscription/design.md
./modules/MOD-03-discovery-subscription/spec.md
./modules/MOD-04-trial-referral/design.md
./modules/MOD-04-trial-referral/spec.md
./modules/MOD-05-subscription-changes/design.md
./modules/MOD-05-subscription-changes/spec.md
./modules/MOD-06-daily-orders-capacity/design.md
./modules/MOD-06-daily-orders-capacity/spec.md
./modules/MOD-07-cook-unavailability-backup/design.md
./modules/MOD-07-cook-unavailability-backup/spec.md
./modules/MOD-08-delivery-rider/design.md
./modules/MOD-08-delivery-rider/spec.md
./modules/MOD-09-steel-box-tracking/design.md
./modules/MOD-09-steel-box-tracking/spec.md
./modules/MOD-10-service-failures-compensation/spec.md
./modules/MOD-11-ratings/spec.md
./modules/MOD-12-ops-alerts/spec.md
./modules/MOD-13-payments-payouts-reconciliation/spec.md
./modules/MODULES.md
./requirement.md
… (cut; 138 lines in full)
```

</details>

🔧 **Bash** — Read rest of module index, design, decisions

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; sed -n 80,257p modules/MODULES.md; sed -n 1,120p modules/DESIGN.md; sed -n 280,348p requirement.md
```

<details><summary>Result</summary>

````
### MOD-11 RAT: Ratings
- **Covers:** customers rate cooks (FR-60). The rating is used by MOD-06 for allocation.
- **Open:** Q-26.

### MOD-12 OPS: Ops Alerts & Console
- **Covers:** alert the ops team to problems before the customer calls, in place of WhatsApp groups (FR-70).
- **Open:** Q-28 (which events alert).

### MOD-13 FIN: Payments, Payouts & Reconciliation
- **Covers:** advance payments, refunds and credits, compensation, 10% commission per meal (FR-81, BR-10, D-04), weekly cook payouts (FR-24, BR-05), referral rewards, and month-end books that tally to the rupee (FR-80, FR-82, NFR-02).
- **Open:** Q-13, Q-16a, Q-17, Q-29, Q-30. The payment gateway was not discussed (Section 8).

---

## 3. Dependencies

```
MOD-01 IAM  ◄──── every module (login and role)

MOD-02 COOK ──► MOD-03 SUB ──► MOD-05 CHG ──► MOD-06 ORD ──► MOD-08 DLV ──► MOD-09 BOX
     │              │                             ▲    │           │
     │              ▼                             │    ▼           ▼
     │          MOD-04 PRM            MOD-11 RAT ─┘  MOD-07 BKP   MOD-10 CMP
     │                                                 │           │
     └──────────────► MOD-13 FIN ◄─── payments, credits, compensation, payouts
… (cut; 366 lines in full)
````

</details>

🔧 **Bash** — Read remaining shared design and section headings

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1"; sed -n 120,310p modules/DESIGN.md; grep -n '^## ' modules/MOD-06*/design.md modules/MOD-01*/spec.md
```

<details><summary>Result</summary>

````
                                └─ ledger_entry         (MOD-13)
trial ─ meal                    referral ─ ledger_entry
delivery_run ─ run_kitchen ─ cook_profile          alert ─ alert_rule   setting
```

`meal` (owned by MOD-06) is the centre of the model: one lunch, for one person, on one working day.

---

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
… (cut; 214 lines in full)
````

</details>

**🤖 Claude:**

I've read the requirement doc, the module index and the shared design. This folder only holds documents so far (no code), so I'm writing a CLAUDE.md about how the docs work.

🔧 **Write** `CLAUDE.md` (39 lines)

<details><summary>Result</summary>

```
File created successfully at: /Users/coditas/Desktop/AI Assignment/Assignment 1/CLAUDE.md (file state is current in your context — no need to Read it back)
```

</details>

**🤖 Claude:**

I created [CLAUDE.md](CLAUDE.md) for this folder.

This folder only holds documents so far (no code), so the file has no build, lint or test commands. Instead it covers:

- **Where this folder sits:** it's inside a parent repo whose `server/`, `web/` and `specifications/` folders belong to the Interview Tracking System, a separate project. The file warns future sessions not to mix the two.
- **Which documents to read, in order:** [requirement.md](requirement.md) (v0.3), then [MODULES.md](modules/MODULES.md), then [DESIGN.md](modules/DESIGN.md), then each module's `spec.md` and `design.md`.
- **Rules for editing the documents:** nothing gets added that the requirements don't support, and the labels TBD, interim default, Derived and Analyst Proposals keep their meanings. It also covers how open questions are numbered (next is Q-62), the ID patterns, and the fixed section order for specs and designs.
- **The agreed design for when code is written:** Express + `node:sqlite` + React/Vite, money stored as whole paise, a server-side IST clock, append-only tables, the event bus and job scheduler, API conventions and which security controls are in scope.

One thing in the documents is out of date: the folder-layout table in [MODULES.md](modules/MODULES.md) (Section 5) still says every `design.md` is "To do". Designs actually exist for MOD-01 to MOD-09. Only MOD-10 to MOD-13 are still missing.
