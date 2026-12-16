# Code Quality Review checklist

Apply the sections that fit the scope. Each item is a question; a problem is a candidate finding. Prefer findings with real consequences over style preferences.

## Contents
1. Correctness and bugs
2. Error handling
3. Architecture and boundaries
4. Maintainability
5. Reusability and duplication
6. Data and API contracts
7. Tests
8. Security smells (brief — hand off to /security-review)
9. Frontend-specific
10. Where to look in code

## 1. Correctness and bugs
- **Boundaries:** off-by-one, `<` vs `<=`, inclusive/exclusive ranges, empty arrays, single item, max values.
- **Null/undefined:** values that can be missing (optional fields, not-found lookups, failed parses) used without a check.
- **Types and coercion:** `==` vs `===`, string vs number comparisons, `parseInt` without radix, truthiness bugs (`0`, `''` treated as missing), floating-point for money.
- **Async:** missing `await` (unhandled promise, wrong order), `forEach` with async callbacks, race conditions between concurrent requests, check-then-write without a transaction or lock.
- **State and mutation:** mutating shared objects or function arguments, mutating React state directly, stale closures.
- **Dates and time:** time zones, using the client clock for business rules, DST, date-only vs datetime confusion.
- **Logic vs spec:** does the code do what the requirement/acceptance criterion says, including the edge cases it lists?
- **Dead or unreachable branches** that suggest a logic mistake.

## 2. Error handling
- Errors swallowed (`catch {}` or `catch` that only logs) on paths where the caller needs to know.
- Errors returned in an inconsistent shape, or with the wrong HTTP status (200 with an error body, 500 for validation).
- Internal details (stack traces, SQL) leaked to clients.
- Partial failure: multi-step writes that can leave data half-updated without a transaction or compensation.
- Input validated at the boundary (API, form) rather than deep inside, and validation shared rather than duplicated.
- Resource cleanup in `finally` (files, connections, locks).

## 3. Architecture and boundaries
- Does the code follow the project's stated layering (e.g. routes → service → repository)? Business logic in routes/controllers or UI components? SQL outside the data layer?
- Do modules reach into each other's internals or tables instead of using their public interface?
- Single responsibility: files/classes/functions doing several unrelated jobs ("god" services, 500-line components).
- Coupling: hard-coded dependencies that make testing hard; circular imports.
- Configuration and magic values: hard-coded URLs, limits, business constants that should be config/settings/constants.
- Side effects in the right place (events/jobs vs inline), consistent with project conventions.
- Is new code consistent with existing patterns, or does it introduce a second way to do the same thing?

## 4. Maintainability
- Names say what things are/do; no misleading names; consistent vocabulary with the domain/spec.
- Function length and nesting depth reasonable; complex conditions extracted into named helpers.
- Comments explain *why*, not *what*; no stale or misleading comments; no large commented-out code.
- No dead code, unused exports, unused dependencies.
- Consistent formatting with the project (only flag if no formatter is configured).
- Logging is useful (context, levels) and not noisy.

## 5. Reusability and duplication
- Copy-pasted logic in several places (validation, formatting, permission checks, fetch wrappers) that should be one shared helper — especially when copies have already drifted.
- Existing shared utilities/components ignored in favour of a new local version.
- Abstractions that are premature: a generic framework built for one use, over-configurable helpers. Reuse should reduce code, not add indirection.
- Components/functions taking too many parameters or boolean flags that switch behaviour (split them).

## 6. Data and API contracts
- Request/response shapes consistent with the API conventions (naming case, envelope, error format, pagination).
- Input from clients never trusted for computed or privileged values (prices, roles, owner IDs).
- Database: constraints (NOT NULL, UNIQUE, FK) match the rules the code assumes; migrations reversible or at least ordered; no schema drift between migration and code.
- IDs, enums and status values use the shared definitions, not string literals scattered around.

## 7. Tests
- Important logic (business rules, calculations, state transitions, permissions) has tests; acceptance criteria map to tests where the project expects that.
- Tests cover failure and edge paths, not just the happy path.
- Tests are deterministic (no reliance on real time, network, ordering) and readable.
- If cheap and safe, run the project's existing test command and report the result; otherwise say tests weren't run.

## 8. Security smells (brief)
Flag in one line and recommend `/security-review` for depth:
- String-built SQL/shell/HTML with user input (injection, XSS via `dangerouslySetInnerHTML`/`innerHTML`).
- Missing authentication/authorisation or ownership checks on endpoints.
- Secrets or credentials in code or committed config.
- Sensitive data in logs or responses.

## 9. Frontend-specific
- Components mixing data fetching, business logic and presentation heavily — consider hooks/services.
- Prop drilling through many layers where context or composition fits.
- Effects used for things that should be derived values or event handlers.
- Keys, controlled vs uncontrolled inputs, form state handled consistently.
- API calls centralised (one client with auth/error handling) rather than raw `fetch` everywhere.

## 10. Where to look in code
- Project rules: `CLAUDE.md`, `README*`, `docs/`, `specifications/`, `modules/*/design.md`, lint configs.
- Swallowed errors: `grep -rnE "catch *\([^)]*\) *\{ *\}|catch *\{ *\}|\.catch\(\(\) *=> *\{\}\)"`.
- Loose equality: `grep -rnE "[^=!]==[^=]"`.
- Missing awaits: async functions called without `await` or `.then`.
- Duplication: search for distinctive literals or function names appearing in several files.
- TODO/FIXME/HACK: `grep -rnE "TODO|FIXME|HACK|XXX"`.
- Raw SQL with template strings: `grep -rnE "\`(SELECT|INSERT|UPDATE|DELETE)[^\`]*\\$\{"`.
