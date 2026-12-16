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

```js
export default {
  code: 'chg',
  routes: () => router,          // mounted under /api/v1
  init: () => { bus.on(...) },   // subscribe handlers, upload access rules, etc.
  jobs: [{ name, schedule, run }],
};
```

## Core API (server/src/core)

| Need | Use | Never |
|---|---|---|
| Current time | `clock.now()`, `nowIso()`, `istDate()`, `istTime()`, `istToUtc(date, time)` | `new Date()`, `Date.now()`, any time sent by the app |
| Working days, cut-off | `calendar.isWorkingDay`, `workingDays`, `addWorkingDays`, `mondayOf`, `monthBounds`, `cutoffAt(date, cookingStartTime, minutesBefore)`, `isAtOrAfterCutoff(cutoff)` | own date maths; excluding public holidays (D-16) |
| Money | `money.rupeesToPaise`, `percentOf`, `mulDivHalfUp`, `roundHalfUp`, `sum`, `assertPaise`, `formatRupees` | floats, `* 0.1`, `toFixed` |
| Distance | `geo.distanceKm`, `withinKm` | |
| Transactions | `tx.immediate((conn) => { … })` — synchronous, rolls back on throw, nests by joining | `await` inside it; check-then-write outside it |
| Events | `bus.publish(type, payload)` — inside a transaction it runs after commit; also written to `domain_event` | publishing before the write is committed; relying on a handler to succeed |
| Jobs | `jobs` entries on the module object; `run_key` per date/cook so it runs once | `setInterval`; jobs that redo work on restart |
| Settings | `settings.get('<module>.<name>')` at call time; define the key in `seed/settings.js` | hard-coded values for an open question; caching the value in a module variable |
| Errors | `throw fail('AFTER_CUTOFF', 'message', { details })` or `new AppError(code, status, details, msg)`; codes in `CODES` | `res.status(…).json(…)` by hand; leaking internal errors |
| Validation | `validate(schema, req.body)` | trusting body fields for amounts, ids of other users, roles |
| Auth | `auth()`, `guard('COOK', 'OPS')` on every route except `POST /auth/*`; ownership in the service | role checks only in the web app |
| Notifications | `notify.send(userId, { kind, title, body, refType, refId })` | new channels (DESIGN.md 7) |
| Uploads | `uploads.saveImage`, `addAccessRule` | storing files under the web root |

## Data

- Tables `snake_case`, singular. `id INTEGER PRIMARY KEY` for server rows; `TEXT` UUID made on the phone for rider actions and box movements (idempotent retries).
- Money columns `INTEGER` ending `_paise`. Booleans `INTEGER` 0/1. Enums `TEXT CHECK (col IN (…))`.
- `created_at`, `updated_at` UTC ISO text; `created_by` where a person acts. Dates `YYYY-MM-DD` IST.
- Append-only tables (`ledger_entry`, `meal_change`, `rider_action`, `box_movement`, `meal_event`, `fault_decision`, plus any the module design names): add the line `-- @append-only <table>` in the migration. Corrections are new rows.
- `REFERENCES` only to tables created in an earlier-sorting migration (see the note at the top of `000_core.sql`).
- Unique indexes for idempotency keys (payments, refunds, payouts, rider actions, box movements).

## Business rules every module must respect

- **Meal** is the centre: one lunch, one person, one working day. Only ORD writes `meal.status` — other modules call `ord.transition(...)` / `ord.reschedule(...)` etc.
- **Cut-off** = cook start − `cutoff.minutesBeforeCooking` (default 15). A request **at** the cut-off is late. Server time only.
- **Commission** 10% is added **on top** of the cook's price (D-09); cook price is whole rupees, stored in paise.
- **Amounts** are always calculated on the server; any amount in the request body is ignored.
- **Payment success** only from the gateway's signed callback.
- **Least data**: cooks never see subscriber names, phones or addresses; riders see only today's run.
- **v0.3 decisions** override the spec: follow the module design's "Spec deltas (v0.3)".

## API

- Base `/api/v1`, JSON, `camelCase`, money fields end in `Paise`.
- Errors `{ error: { code, message, details } }`; 400 validation, 401, 403, 404, 409 rule conflict (capacity, cut-off, duplicate, state), 422 business refusal.
- Lists: `?limit=50&cursor=<id>` → `{ items, nextCursor }`.
- Idempotent endpoints return the first result on repeat.
- Times: ISO UTC, plus `…Local` IST fields for display where useful.

## Tests

- `npm test` runs `test/**/*.test.js` and `src/**/*.test.js` with `node --test`.
- `setupTest({ now: '2026-12-14 08:00' })` once per file → fresh `:memory:` db, migrations, fake clock, settings.
- `t.clock.set('YYYY-MM-DD HH:MM[:SS]')` (IST) before every time-dependent step.
- `startHttp()` → `http.get/post/...(url, { body, token })` returning `{ status, body }`.
- `useTestAuth()` only until IAM's real session resolver exists.
- `factories.define(name, builder)` / `factories.build(name, overrides)`.
- Test names start with the TC id: `test('CHG-TC-03 Skip exactly at cut-off is late', …)`.
