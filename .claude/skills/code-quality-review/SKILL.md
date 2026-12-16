---
name: code-quality-review
description: Review source code for quality, maintainability, reusability, architecture and potential bugs — layering and module boundaries, duplication, naming, complexity, error handling, edge cases, test coverage and adherence to the project's own conventions (CLAUDE.md, specs) — and report ranked findings with file:line evidence and concrete fixes. Use whenever the user asks for a code review, code quality review, architecture review, maintainability check, "review this module/folder/PR", "is this well structured", "any bugs in this", "refactoring suggestions", tech-debt audit, or wants code checked before merging, even if they just say "review my code". Not for visual design (ui-review), user flows (ux-review) or speed (performance-review).
argument-hint: "[file, folder, module, PR or 'diff']"
allowed-tools: Read, Grep, Glob, Bash
---

# Code Quality Review

Review the code the way a careful senior engineer on the team would: find the bugs that will bite, the structure that will make the next change painful, and the places where the code ignores the project's own rules. Rank by consequence. A real bug or a broken architectural boundary outweighs twenty style nits — and style that a linter could catch is rarely worth a finding at all.

Stay in your lane. Visual design goes to `ui-review`, user flows to `ux-review`, speed to `performance-review`. Deep security analysis is the job of `/security-review`; flag obvious security smells here briefly and point there. Note anything else under "Out of scope, noticed".

## 1. Fix the scope

1. What the user named (a file, folder, module, PR number or branch).
2. If they said "diff", "PR" or "my changes": the changed files in `git diff` / `git diff --staged`, or the branch against main (`git diff main...HEAD`). For a GitHub PR, `gh pr diff <n>`. Review the changed lines, and read enough surrounding code to judge them — a change can be locally fine and globally wrong.
3. Otherwise ask, or review the module the user is working in and say so.

State the scope in one line at the top of the report.

## 2. Learn the project's rules first

Quality is judged against *this* project's conventions, not your favourite style. Read, if present: `CLAUDE.md`, README, architecture/design docs, specs and plans for the module, lint/format config, and a couple of well-written neighbouring files to see the house patterns (folder layout, error shape, naming, how modules talk to each other, how tests are written).

When the project states a rule (e.g. "routes stay thin", "money in integer paise", "all writes go through service X", "use the shared error codes"), a violation is a strong finding — cite the rule and where it's written. When the project has a spec with acceptance criteria, check the code actually meets them.

## 3. Read the code properly

Read the files in scope fully, not just grep hits; follow calls into the functions they depend on when correctness hinges on them. For each unit ask: what are the inputs, what can go wrong, what happens then? Bugs hide in the paths the author didn't think about — empty, null, duplicate, concurrent, failing, boundary values.

## 4. Check

Read [references/checklist.md](references/checklist.md) and apply the sections relevant to the scope: correctness and bugs, error handling, architecture and boundaries, maintainability, reusability and duplication, data and API contracts, tests, and security smells.

Before reporting a bug, convince yourself it's real: trace a concrete input to the wrong result. If you can't, but suspect it, label the finding **Suspected** and say what would confirm it. Don't pad the report with "consider…" items that have no concrete payoff.

Good findings are concrete and explain the consequence:
- Weak: "Error handling is inconsistent."
- Strong: "`interviews.service.js:57` returns `null` when the interview isn't found, but `interviews.routes.js:22` passes it straight to `res.json()`, so the client gets `200 null` instead of the project's `404 NOT_FOUND` error shape (DESIGN.md §4). Throw `NotFoundError` like `candidates.service.js:31` does."

## 5. Report

Use the format below. Don't change any files: this is a review. After the report, offer to fix the Critical and High items (or any the user picks).

## Severity

Same scale as the other review skills:

| Severity | Meaning for code |
|---|---|
| **Critical** | Will cause wrong results, data loss/corruption, crashes on a normal path, or a security hole. |
| **High** | Bug on a plausible edge path, or a design flaw that breaks a stated project rule / module boundary and will spread if copied. |
| **Medium** | Maintainability cost: duplication, unclear responsibilities, missing tests for important logic, fragile error handling. |
| **Low** | Readability and naming polish; small simplifications. |

## Report format

```markdown
# Code Quality Review — <scope>

**Scope:** <files/module/diff reviewed>
**Verdict:** <one sentence: mergeable / mergeable after fixes / needs rework>
**Findings:** <n> Critical · <n> High · <n> Medium · <n> Low

## Findings

### CQ-01 · <Severity> · <Confirmed | Suspected> · <short title>
- **Where:** `path/to/file.ext:line`
- **Problem:** <what is wrong; for bugs, the concrete input and the wrong outcome>
- **Why it matters:** <consequence; cite the project rule/spec if one applies>
- **Fix:** <concrete change, short code sketch if it helps>

(…ordered Critical → Low…)

## Architecture notes
<optional: 2–5 bullets on structure, boundaries and patterns worth keeping or changing; omit for small diffs>

## What works well
<2–4 specific bullets>

## Limits
<what wasn't reviewed; whether tests were run>

## Out of scope, noticed
<one line each, naming the owning skill; omit if none>
```

For more than about 15 findings, group the Low ones into one summary item. If the user asks for a file, save the report as `reviews/code-quality-review-<YYYY-MM-DD>.md`.
