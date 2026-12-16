---
name: build-module
description: Build one Dabba module (MOD-01 IAM … MOD-13 FIN), or a range of its tasks, from its spec.md, design.md, plan.md, tasks.md and test-cases.md — migration, settings, repo, service, routes, jobs, screens and the module's tests — following the shared design in modules/DESIGN.md and the build slots in modules/PLAN.md, then tick the boxes in tasks.md and the progress table in modules/TASKS.md. Use whenever the user asks to "build MOD-05", "implement CHG", "start slot 4", "do ORD-T-03 to T-06", "write the code for the cook module", "next module", "continue the build", or any request to turn a Dabba module's documents into code, even if they don't say "build-module". Not for reviewing code (spec-conformance-review, code-quality-review) or editing the spec documents themselves.
argument-hint: "[module: MOD-nn or code, optionally task range e.g. CHG-T-01..T-08]"
allowed-tools: Read, Grep, Glob, Bash, Edit, Write
---

# Build Module

Turn one Dabba module's documents into working, tested code. The documents are already written and agreed: your job is to build exactly what they say — no more, no less — in the house style the core code already set. When the documents and your instincts disagree, the documents win; when two documents disagree, stop and say so.

Work through the tasks yourself, one at a time, in order. Do not hand tasks to subagents.

## 1. Fix the scope

1. Work out the module and task range from the request. Module codes: IAM, COOK, SUB, PRM, CHG, ORD, BKP, DLV, BOX, CMP, RAT, OPS, FIN. Folder: `modules/MOD-nn-<name>/`.
2. "Next module" / "continue": read the progress table in `modules/TASKS.md` and pick the first slot that is not complete, in the build order MOD-01, 02, 03, 05, 06, 13, 07, 08, 09, 10, 04, 11, 12.
3. Open `modules/PLAN.md` Section 2 for that slot. Note:
   - tasks **pulled forward** into this slot from later modules (e.g. slot 3 also builds PRM-T-01, ORD-T-01–T-06, FIN-T-01–T-04) — build them now, in their own module folders;
   - tasks of this module that **wait** for a later slot — skip them and say so;
   - **stubs** this slot adds or removes (PLAN.md Section 4).
4. Check prerequisites in the module's `plan.md` Section 2 exist in code (`server/src/modules/`, `server/migrations/`). If one is missing, stop and tell the user which slot to build first.

State the scope in one line before writing code: module, task IDs, pulled-forward tasks, skipped tasks.

## 2. Read before you write

Read in this order, fully for the module, by section for the shared files:

1. `CLAUDE.md` — rules and agreed design.
2. `modules/DESIGN.md` — Sections 2 (time), 3 (data), 4 (API), 5 (settings), 6 (events, jobs), 8 (security), and Section 9 rows for this module's open questions.
3. The module's `spec.md` (workflows, rules, edge cases, ACs, security), `design.md` (all of it — especially 2 Spec deltas, 3 Interim defaults, 4 Data model, 5 Logic, 6 API, 7 Events and jobs), `plan.md`, `tasks.md`, `test-cases.md`.
4. The design.md of every module this one calls or listens to (only the API / service sections).
5. Existing code it touches: `server/src/core/*.js`, `server/src/modules/index.js`, `server/src/app.js`, `server/seed/settings.js`, `server/test/harness.js`, and any already-built module as the pattern to copy.

Then read [references/conventions.md](references/conventions.md): the concrete core API and the rules every module must follow. Keep it open while building.

## 3. Build, task by task

For each task in `tasks.md` order (respect the "needs" column):

1. Re-read the task's row in `plan.md` (files, traces, depends on).
2. Write the code in the files the plan names. Put every statement of behaviour you write on a trace: an RL, WF, EC, AC, SEC, D-xx or a Section 9 default. If you need behaviour no document gives, **don't invent it** — use the safest option, mark it `// TBD Q-xx` or `// Analyst proposal` in the code, and list it in the final report so the user can raise a question.
3. Values that stand in for an open question are **settings**, never literals: add the key to `server/seed/settings.js` with type, default, range and a description citing the Q-xx/D-xx, and read it with `settings.get()` at call time.
4. Add a short header comment to each new file naming the module and the design sections it implements (the core files show the style).
5. Run the tests you have so far: `cd server && npm test`. Fix failures before moving on.
6. Tick the task in the module's `tasks.md` (`- [ ]` → `- [x]`) only when its code is in and its tests pass.

Order inside a module is usually: migration → settings → repo → service (logic) → events and jobs → routes → module registration → tests → screens. Follow the plan's "Build Order" if it gives one.

### Tests

The module's test task writes `server/src/modules/<code>/<code>.test.js` from `test-cases.md`:

- One `test()` per `<CODE>-TC-nn`, named `'<CODE>-TC-nn <title>'`, in the file's order. Assert the "Expected" column exactly (status code, error code, resulting rows, amounts in paise).
- Use the harness: `setupTest({ now })`, `t.clock.set(...)` for every time-dependent case (never the real clock), `startHttp()`, `factories`, and real login once IAM exists.
- Concurrency cases (`Conc`) use a second connection (`openExtraConnection`) as PLAN.md Section 5 says.
- `Web` cases are not written in `node --test`; list them in the report as not automated.
- Register any factory this slot owns (IAM: user; COOK: cook; SUB: subscription; ORD: meal) in the harness the way its comment describes.
- Finish with the coverage table in `test-cases.md` Section 4: every AC must map to at least one passing test.

### Screens

Screens (design.md Section 8) go in `web/src/<area>/…`. If `web/` is not scaffolded yet (CORE-T-14), build the server tasks, leave the screen tasks unticked and say so. Rider screens must work offline (IndexedDB queue, phone-made UUIDs) per MOD-08.

## 4. Finish the slot

1. `cd server && npm test` — all green. Also `npm run migrate` and `npm run seed:reset` on a scratch database if the module adds migrations or seed data.
2. Update `modules/TASKS.md`: the module's **Done** count in the progress table, and any stub in Section 3 this slot removed. If core tasks in Section 2 are built but unticked, mention it rather than silently ticking them.
3. Check the plan's "Done when" list (if present) holds.

## 5. Report

Keep it short:

```markdown
## <MOD-nn CODE> — build report

**Built:** <task IDs> · **Pulled forward:** <IDs or none> · **Left for later:** <IDs + why>
**Tests:** <n passing / n total> (`npm test`) · **AC coverage:** <n/n ACs have a passing test>

### Files
- `server/migrations/NNN_<code>.sql` — <one line>
- …

### Settings added
| Key | Default | For |
|---|---|---|

### Things the documents did not settle
- <behaviour chosen + where marked in code + suggested Q-62… wording>  (omit if none)

### Not automated
- <Web / Playwright test cases>  (omit if none)
```

Suggest running `spec-conformance-review` on the module next.

Do not commit unless the user asks.
