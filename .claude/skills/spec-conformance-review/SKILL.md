---
name: spec-conformance-review
description: Check that a Dabba module's code does what its documents say — every workflow (WF), business rule (RL), edge case (EC), acceptance criterion (AC) and security control (SEC) in spec.md, every v0.3 spec delta and interim default in design.md, the API, events, jobs and data model in design.md, and every task ticked in tasks.md — and report gaps, deviations and untraced behaviour with file:line evidence against the document line. Use whenever the user asks "does MOD-05 match the spec", "spec review", "conformance check", "traceability check", "are all ACs covered", "is CHG done", "check the module against its design", "verify before ticking the slot", or wants a built Dabba module checked against requirement.md / spec / design, even if they don't say "conformance". Not for general code quality (code-quality-review), speed (performance-review), visual design (ui-review) or user flows (ux-review).
argument-hint: "[module: MOD-nn or code, or 'diff']"
allowed-tools: Read, Grep, Glob, Bash
---

# Spec Conformance Review

Answer one question: **does the code do exactly what the Dabba documents say, and nothing they don't?** The documents were agreed with the client; the code is the claim. Every finding pairs a document line with a code line (or the absence of one).

This is not a style review. Naming, structure and duplication go to `code-quality-review`; speed to `performance-review`; screens' look to `ui-review`; flows to `ux-review`. Note those under "Out of scope, noticed".

Work through the checks yourself, in order. Do not hand them to subagents.

## 1. Fix the scope

1. The module the user named (`MOD-nn` or code). Folder `modules/MOD-nn-<name>/`; code `server/src/modules/<code>/`, its migration, its settings in `server/seed/settings.js`, its screens in `web/src/<area>/`.
2. "diff" / "my changes": the changed files (`git diff`, `git diff --staged`), mapped to the module(s) they belong to; review those modules' documents against the changed code.
3. Include tasks pulled forward into an earlier slot (`modules/PLAN.md` Section 2) — e.g. ORD-T-01–T-06 live in slot 3 — and exclude tasks the plan says wait for a later slot.

State the scope in one line at the top of the report.

## 2. Build the checklist from the documents

Read the module's `spec.md`, `design.md`, `plan.md`, `tasks.md`, `test-cases.md`, plus `modules/DESIGN.md` (Sections 2–9) and `CLAUDE.md`. Extract every checkable item into a working list:

| Source | Items |
|---|---|
| spec.md | `-WF-nn`, `-RL-nn`, `-EC-nn`, `-AC-nn`, `-SEC-nn` |
| design.md §2 | Spec deltas (v0.3): where the code must follow the decision, **not** the spec text |
| design.md §3 + DESIGN.md §9 | Interim defaults and their setting keys |
| design.md §4 | Tables, columns, types, CHECKs, unique keys, append-only tables |
| design.md §5 | Logic steps and state transitions |
| design.md §6 | Endpoints: method, path, roles, request, response, error codes |
| design.md §7 | Events published/consumed, jobs and their run keys |
| design.md §10 / plan.md §5 / test-cases.md §4 | AC → test mapping |
| tasks.md | Ticked tasks (each claims to be done) |

Where design and spec disagree, the design's "Spec deltas (v0.3)" wins; anywhere else a disagreement between documents is itself a finding (type **Doc conflict**) — don't guess which is right.

## 3. Trace each item to code

For each item, find the code that implements it and read it — not just a grep hit. Follow calls into other modules' services when the rule depends on them (e.g. a status write must go through `ord.transition`). Decide one status:

- **Met** — code does it, and a test proves it.
- **Met, untested** — code does it, no test asserts it.
- **Partial** — some paths or conditions missing.
- **Deviates** — code does something different (wrong boundary, wrong error code, wrong status, wrong amount).
- **Missing** — no code.
- **N/A** — task deferred to a later slot by PLAN.md (say which).

Then read [references/checklist.md](references/checklist.md) and run the cross-cutting checks (cut-off, time, money, append-only, ownership, settings, events, idempotency, data per role).

Finally, look the other way: **untraced behaviour** — code that enforces a rule, limit, status or amount that no document gives. That is a module adding a requirement, which CLAUDE.md forbids. Report it unless it is marked `TBD Q-xx` / `Analyst proposal` and listed as an open item.

## 4. Run the tests

`cd server && npm test`. Record pass/fail per `<CODE>-TC-nn`. A ticked task whose tests fail, or an AC whose test cases are absent or failing, is a finding. If the tests can't run, say why in Limits and treat AC status as unverified.

Before reporting a deviation, trace a concrete input to the wrong result (e.g. "clock 08:45:00, cook start 09:00 → `POST /meals/7/skip` returns 200; CHG-AC-02 requires 409 `AFTER_CUTOFF`"). If you can't, label it **Suspected** and say what would confirm it.

## 5. Report

Use the format below. Don't change any files. After the report, offer to fix the Critical and High items (using `build-module` conventions) or to draft new open questions (Q-62 onward) for untraced behaviour.

## Severity

| Severity | Meaning for conformance |
|---|---|
| **Critical** | An AC fails, money is wrong by any paisa, a SEC control is missing, a v0.3 decision is ignored, or an append-only / ownership / server-time rule is broken. |
| **High** | A rule, edge case or endpoint deviates or is missing; a ticked task isn't actually done; an open-question value is hard-coded instead of a setting. |
| **Medium** | Met but untested for a rule or edge case; untraced behaviour with limited impact; document conflict to resolve. |
| **Low** | Wording of error messages, response field naming vs design, missing trace comments. |

## Report format

```markdown
# Spec Conformance Review — <MOD-nn CODE>

**Scope:** <module, tasks covered, tasks deferred>
**Verdict:** <one sentence: conforms / conforms after fixes / does not conform>
**Tests:** <n passing / n total> · **ACs:** <n met / n total>
**Findings:** <n> Critical · <n> High · <n> Medium · <n> Low

## Traceability matrix

| Item | Status | Code | Test |
|---|---|---|---|
| CHG-AC-01 | Met | `server/src/modules/chg/service.js:42` | CHG-TC-01, 02 ✅ |
| CHG-RL-04 | Deviates | `…/service.js:88` | — |
| … | | | |

(Every AC, RL, EC, SEC and endpoint appears. Group WF rows under their ACs if the table gets long.)

## Findings

### SC-01 · <Severity> · <Confirmed | Suspected> · <Deviates | Missing | Partial | Untested | Untraced | Doc conflict> · <short title>
- **Document:** `modules/MOD-nn-…/spec.md` <ID> — "<quoted rule>"
- **Code:** `path/file.js:line` (or "none")
- **Problem:** <concrete input → actual vs required outcome>
- **Fix:** <concrete change; name the setting key, error code or service call>

(…ordered Critical → Low…)

## Tasks ticked but not done
<task ID — why; omit if none>

## Untraced behaviour
<code line — what it enforces — suggested Q-xx wording; omit if none>

## Limits
<what wasn't checked; whether tests ran; screens not inspected>

## Out of scope, noticed
<one line each, naming the owning skill; omit if none>
```

For more than about 15 findings, group the Low ones into one item. If the user asks for a file, save the report as `reviews/spec-conformance-<code>-<YYYY-MM-DD>.md`.
