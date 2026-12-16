---
name: performance-review
description: Review the performance of a web app or API — rendering performance, unnecessary re-renders, bundle size and loading times, API efficiency (waterfalls, duplicate or over-fetching calls, missing pagination) and backend hot paths (N+1 queries, missing indexes, blocking work) — separating measured facts from code-based suspicions and giving concrete fixes with file:line evidence. Use whenever the user asks for a performance review, perf audit, "why is this slow", "too many re-renders", "page takes long to load", "optimise this", bundle size, Lighthouse or Core Web Vitals, slow API or query, or wants a change checked for performance before release, even if they don't say "performance review". Not for visual styling (ui-review), user flows (ux-review) or general code quality (code-quality-review).
argument-hint: "[page, component, endpoint, folder or 'diff']"
allowed-tools: Read, Grep, Glob, Bash
---

# Performance Review

Find what makes the product **slow or wasteful** — for the browser, the network and the server — and say how much it matters. Performance advice is only useful when it's proportionate: a missing `useMemo` on a 5-item list is noise; a request waterfall on the landing page is the headline. Rank by real impact on users.

Stay in your lane. Visual issues go to `ui-review`, flow issues to `ux-review`, general code structure to `code-quality-review`. Note anything you see in passing under "Out of scope, noticed".

## 1. Fix the scope

1. What the user named (a page, component, endpoint, query, folder).
2. If they said "diff" or "my changes": the changed files in `git diff` / `git diff --staged` (or against the main branch if the tree is clean), plus whatever those files call.
3. Otherwise: the app's main entry, its first-loaded page(s), and the busiest API endpoints.

State the scope in one line at the top of the report.

## 2. Learn the stack

Identify the framework and data layer before judging: React/Vue/Svelte/Angular, bundler (Vite, webpack, Next.js), data fetching (fetch, axios, React Query/SWR, Redux), server framework, database and ORM/driver. The right fix depends on it — e.g. React Query already dedupes requests; a raw `useEffect` fetch doesn't.

## 3. Measure what you cheaply can

Measured evidence beats inference. Try these if they're cheap and safe in this project (don't install new global tools or change config without asking):
- **Bundle:** run the existing build (`npm run build` / `vite build`) and read the output sizes of the JS/CSS chunks. Note the largest chunks and what's in them.
- **Dependencies:** check `package.json` for heavy libraries (moment, full lodash, big chart/editor/icon packs) used for small tasks.
- **Runtime:** if a browser tool is available, load the page and note request count, waterfalls and total transfer; if the app is running, time key API calls (`curl -w '%{time_total}'`).
- **Database:** for SQL hot paths, inspect the schema for indexes and, when there's a local dev DB, use `EXPLAIN` / `EXPLAIN QUERY PLAN` on the suspect query.

If you can't measure something, review the code and mark the finding **Inferred**. Never present a guessed number as measured.

## 4. Check

Read [references/checklist.md](references/checklist.md) and work through the sections relevant to the scope: rendering and re-renders, loading and bundle, network and API usage, backend and database, memory and leaks, and assets.

For every candidate finding, ask "how often does this run and how big is N?" A cost in a render that fires on every keystroke, or a query inside a loop over every row, matters; a one-off cost on an admin page with 10 rows usually doesn't. Say what N realistically is.

Good findings show the mechanism and the scale:
- Weak: "Consider memoising this component."
- Strong: "`CandidateTable.jsx:31` builds `filtered = candidates.filter(...).sort(...)` on every render, and the parent re-renders on each keystroke in the search box (`SearchBar.jsx:12` lifts state to the page). With ~2,000 rows that's a sort per keypress. Move filtering into `useMemo([candidates, query])` and debounce the query (~200ms)."

## 5. Report

Use the format below. Don't change any files: this is a review. After the report, offer to fix the top items — and for any non-trivial fix, suggest how to measure before/after so the gain is proven.

## Severity

Same scale as the other review skills:

| Severity | Meaning for performance |
|---|---|
| **Critical** | Users wait many seconds or the app/server can fall over: unbounded queries or lists, N+1 on a main page, memory leak, infinite render/request loop. |
| **High** | Clearly slow on a main path: request waterfalls, large unsplit bundle on first load, missing index on a frequently filtered column, expensive work on every keystroke. |
| **Medium** | Measurable waste with moderate impact: duplicate requests, over-fetching, avoidable re-renders of mid-sized trees, unoptimised images. |
| **Low** | Micro-optimisations or hygiene with small real gain. |

## Report format

```markdown
# Performance Review — <scope>

**Scope:** <what was reviewed>
**Measured:** <what was actually measured and the headline numbers, or "nothing measured — code review only">
**Verdict:** <one sentence>
**Findings:** <n> Critical · <n> High · <n> Medium · <n> Low

## Findings

### PERF-01 · <Severity> · <Measured | Inferred> · <short title>
- **Where:** `path/to/file.ext:line`
- **Problem:** <mechanism: what runs, how often, with what N>
- **Impact:** <who waits, how long or how much; numbers if measured>
- **Fix:** <concrete change>
- **Verify with:** <how to measure the improvement>

(…ordered Critical → Low…)

## What works well
<2–4 specific bullets>

## Limits
<what wasn't measured or reviewed>

## Out of scope, noticed
<one line each, naming the owning skill; omit if none>
```

For more than about 15 findings, group the Low ones into one summary item. If the user asks for a file, save the report as `reviews/performance-review-<YYYY-MM-DD>.md`.
