---
name: ui-review
description: Review the visual quality of a web or mobile UI — layout, spacing, alignment, typography, colour, responsiveness and visual consistency — and report findings with file:line evidence and concrete fixes. Use whenever the user asks for a UI review, design review, visual QA, "does this look right", "check the styling", "is this responsive", "pixel check", spacing or alignment issues, or wants a page, component, screen or CSS/Tailwind/styled-components change checked before release, even if they don't say "UI review". Not for user flows or navigation (use ux-review), speed (performance-review) or general code quality (code-quality-review).
argument-hint: "[page, component, folder or 'diff']"
allowed-tools: Read, Grep, Glob, Bash
---

# UI Review

Review how the interface **looks**: whether it is laid out, spaced, aligned, typeset and coloured consistently and holds up at every screen size. The goal is a short list of real, fixable visual problems, each tied to a place in the code, not a lecture on design theory.

Stay in your lane. Flow, navigation and usability problems belong to `ux-review`; slow rendering to `performance-review`; code structure to `code-quality-review`. If you notice one in passing, add it to "Out of scope, noticed" at the end in one line and move on.

## 1. Fix the scope

Work out what to review, in this order:
1. What the user named (a page, component, folder, URL or screenshot).
2. If they said "diff", "my changes", or named nothing: the changed UI files in `git diff` / `git diff --staged` (and against the main branch if the working tree is clean).
3. If there is still nothing obvious, review the main screens reachable from the app's router and say that is what you did.

State the scope in one line at the top of the report so the reader knows what was and wasn't looked at.

## 2. Learn the house style first

Before judging anything, find out what "consistent" means in *this* project. Look for: design tokens or theme files (CSS variables, `tailwind.config.*`, `theme.ts`), a component library (MUI, Chakra, shadcn, custom `components/ui`), global stylesheets, and any design notes in `CLAUDE.md`, README or docs.

Judge against the project's own system. A 13px font is only a finding if the project's scale doesn't have 13px, or if it's unreadable. If the project has no system at all, that absence is itself a finding (usually Medium) and you judge against common practice: a 4/8px spacing scale, a small type scale, WCAG AA contrast.

## 3. Look at it, if you can

Reading CSS tells you intent; seeing the page tells you the truth. If a browser or screenshot tool is available (a built-in browser, Claude in Chrome, Playwright, or the `run` skill to start the app), render the screens in scope at roughly 375px, 768px and 1280px+ wide and look for overflow, wrapping, clipping and misalignment. If the user supplied screenshots or a Figma link, compare against them.

If you can't render, review from code and say so under "Limits" — some findings (exact alignment, visual weight) are then lower confidence, and you should label them that way rather than state them as fact.

## 4. Check

Read [references/checklist.md](references/checklist.md) and work through the sections relevant to the scope: layout, spacing, alignment, typography, colour and contrast, responsiveness, component states, and consistency. You don't need to report on every heading; report what's wrong.

Good findings are specific and verifiable:
- Weak: "Spacing is inconsistent."
- Strong: "`Card.jsx:42` uses `padding: 18px` while every other card uses `var(--space-4)` (16px); the cards don't line up in the grid on `/dashboard`."

## 5. Report

Use the report format in "Report format" below. Do not change any files: this is a review. After the report, offer to fix the Critical and High items (or any the user picks).

## Severity

Use the same scale as the other review skills so reports can be combined:

| Severity | Meaning for UI |
|---|---|
| **Critical** | Content unusable or hidden: overlapping/clipped text, layout broken at a common width, text that fails contrast so badly it can't be read. |
| **High** | Clearly broken-looking or off-brand on a main screen: misaligned grid, wrong fonts, horizontal scroll on mobile, missing focus styles. |
| **Medium** | Noticeable inconsistency: off-scale spacing or sizes, one-off colours, uneven component states. |
| **Low** | Polish: 1–2px nudges, minor rhythm issues, naming of tokens. |

## Report format

```markdown
# UI Review — <scope>

**Scope:** <what was reviewed, how (rendered at which widths / code only)>
**Verdict:** <one sentence: ready / ready after fixes / needs rework>
**Findings:** <n> Critical · <n> High · <n> Medium · <n> Low

## Findings

### UI-01 · <Severity> · <short title>
- **Where:** `path/to/file.ext:line` (and screen/route, width if relevant)
- **Problem:** <what is wrong, observed or inferred — say which>
- **Why it matters:** <effect on the user or on consistency>
- **Fix:** <concrete change, e.g. the token or value to use>

(…ordered Critical → Low…)

## What works well
<2–4 bullets; keep it brief and specific>

## Limits
<what wasn't checked or couldn't be seen>

## Out of scope, noticed
<one line each, naming the skill that owns it; omit if none>
```

For more than about 15 findings, group the Low ones into a single summary item rather than listing each, so the important ones stay visible. If the user asks for a file, save the report as `reviews/ui-review-<YYYY-MM-DD>.md`.
