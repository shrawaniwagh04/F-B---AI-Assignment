---
name: ux-review
description: Review the user experience of an app or feature — user journeys, navigation, usability, forms, feedback, error recovery and interaction flows — by walking each flow step by step and reporting where users get stuck, lost or surprised, with file:line evidence and concrete fixes. Use whenever the user asks for a UX review, usability review, flow review, "walk through the journey", "is this easy to use", "check the navigation", "what happens when X fails", heuristic evaluation, or wants a feature, screen sequence, onboarding, checkout or form checked from the user's point of view, even if they don't say "UX". Not for visual styling (use ui-review), speed (performance-review) or code quality (code-quality-review).
argument-hint: "[feature, flow, user role or 'diff']"
allowed-tools: Read, Grep, Glob, Bash
---

# UX Review

Review how the product **works for the person using it**: can each type of user complete their tasks, find their way around, understand what's happening, and recover when something goes wrong? The output is a map of the journeys you walked and a ranked list of friction points, each tied to a place in the code.

Stay in your lane. How things look (spacing, fonts, colour) belongs to `ui-review`; slowness to `performance-review`; code structure to `code-quality-review`. If you notice one in passing, add it to "Out of scope, noticed" in one line.

## 1. Fix the scope

Work out what to review, in this order:
1. What the user named (a feature, flow, role such as "customer" or "admin", or a set of screens).
2. If they said "diff" or "my changes": the flows touched by the changed files in `git diff` / `git diff --staged` (or against the main branch if the tree is clean).
3. Otherwise: the core journeys of the app, picked from the router and the requirements.

State the scope in one line at the top of the report.

## 2. Understand who the users are and what they're trying to do

UX can only be judged against goals. Look for requirements, specs, user stories, README or `CLAUDE.md` to learn the user roles and their key tasks. If the project has written requirements (e.g. `FR-xx` acceptance criteria), use them as the definition of "done right" and cite them in findings.

If there are no written goals, infer the 3–6 most important tasks from the routes and screens, and list them as assumptions so the user can correct you.

## 3. Map the journeys

For each task in scope, trace the path through the code: route → page/component → actions → API calls → resulting state and next screen. Write it down as a short numbered path, for example:

```
J1 · Candidate applies for a job (role: candidate)
  1. /jobs (JobList.jsx) → click "Apply"
  2. /jobs/:id/apply (ApplyForm.jsx) → fill form → POST /api/applications
  3. success → toast + redirect /applications   |  failure → ???
```

Mark the gaps as you go: missing failure branches, dead ends, steps that need information the user doesn't have yet. These are usually the most valuable findings. If you can run the app (a browser tool or the `run` skill), click through the journeys for real; otherwise trace them in code and say so under "Limits".

## 4. Check

Read [references/checklist.md](references/checklist.md) and apply the sections relevant to each journey: navigation and wayfinding, task flow, forms and input, feedback and system status, errors and recovery, empty/first-use states, consistency, accessibility of interaction, and the Nielsen heuristics as a final sweep.

Good findings describe what the user experiences, then point to the cause:
- Weak: "Error handling could be better."
- Strong: "If `POST /api/applications` fails, `ApplyForm.jsx:88` only logs to console: the user sees the spinner stop and nothing else, and their typed answers are kept, but there's no message telling them to retry."

## 5. Report

Use the format below. Don't change any files: this is a review. After the report, offer to fix the Critical and High items (or any the user picks).

## Severity

Same scale as the other review skills, so reports can be combined:

| Severity | Meaning for UX |
|---|---|
| **Critical** | A user can't complete a core task, loses data/work, or takes an irreversible action without warning. |
| **High** | A core task is confusing enough that many users will fail or need help: dead ends, silent failures, missing navigation back, unclear next step. |
| **Medium** | Friction that slows users or causes errors: extra steps, poor validation messages, inconsistent patterns, missing empty states. |
| **Low** | Polish: wording, minor shortcuts, small consistency gaps. |

## Report format

```markdown
# UX Review — <scope>

**Scope:** <roles and journeys reviewed; walked in the app or traced in code>
**Verdict:** <one sentence>
**Findings:** <n> Critical · <n> High · <n> Medium · <n> Low

## Journeys reviewed
<J1…Jn as short numbered paths, gaps marked ⚠ with the finding ID>

## Findings

### UX-01 · <Severity> · <short title>
- **Journey / step:** J2 step 3 (role)
- **Where:** `path/to/file.ext:line`
- **What the user experiences:** <in the user's terms>
- **Why it matters:** <task failure, error, lost time, lost trust; cite the requirement if there is one>
- **Fix:** <concrete change>

(…ordered Critical → Low…)

## What works well
<2–4 specific bullets>

## Assumptions and limits
<assumed users/tasks, what wasn't walked>

## Out of scope, noticed
<one line each, naming the owning skill; omit if none>
```

For more than about 15 findings, group the Low ones into one summary item. If the user asks for a file, save the report as `reviews/ux-review-<YYYY-MM-DD>.md`.
