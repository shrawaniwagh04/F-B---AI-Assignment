# UX Review checklist

Apply the sections that fit each journey. Each item is a question; a "no" is a candidate finding.

## Contents
1. Navigation and wayfinding
2. Task flow
3. Forms and input
4. Feedback and system status
5. Errors and recovery
6. Empty, first-use and edge states
7. Consistency and conventions
8. Accessibility of interaction
9. Roles, permissions and multi-device
10. Heuristic sweep (Nielsen)
11. Where to look in code

## 1. Navigation and wayfinding
- Can the user always tell where they are (page title, active nav item, breadcrumbs)?
- Can they get back (browser back works, no traps in modals or wizards, a visible way out)?
- Are the main destinations reachable within 1–2 clicks from anywhere?
- Do URLs reflect state, so pages can be refreshed, bookmarked and shared (filters, tabs, selected item)?
- Does refreshing mid-flow lose progress?
- Are unknown routes handled (404 page with a way home) and unauthorised routes redirected with an explanation?
- After login, is the user taken where they were going, not always the home page?

## 2. Task flow
- Is the number of steps proportional to the task? Any step that could be skipped, merged or defaulted?
- Is the next action obvious at each step (one primary action)?
- Does the flow ask for information before the user can know it?
- Are long or multi-step flows saved as the user goes, with progress shown?
- After finishing, does the user land somewhere sensible with confirmation of what happened?
- Are frequent tasks fast (shortcuts, bulk actions, sensible defaults, remembered choices)?

## 3. Forms and input
- Every field has a visible label (not placeholder-only); required vs optional is clear.
- Input types fit the data (email, tel, number, date pickers) and mobile keyboards.
- Validation happens at a sensible time (on blur or submit, not on every keystroke while typing) and messages say how to fix it ("Enter a date after today", not "Invalid input").
- Server-side errors are mapped back to the right field.
- Input is preserved after an error or failed submit.
- Submit is protected against double submission (button disabled / idempotent).
- Formats are forgiving (spaces in phone numbers, case in emails) or clearly stated.

## 4. Feedback and system status
- Every action gives feedback within ~100ms (pressed state, spinner) and a result (success message, updated list).
- Long operations show progress and, where possible, can be cancelled.
- Optimistic updates are rolled back visibly if the server rejects them.
- Statuses (pending, approved, failed…) are labelled in words users understand, not internal codes.
- Notifications/toasts stay long enough to read and don't hide important controls.

## 5. Errors and recovery
- What happens on network failure, server 500, timeout, 401/403, 404, validation error? Trace each branch; silent failures (console-only, swallowed `catch`) are High.
- Error messages say what happened and what to do next, in plain language, without stack traces or raw JSON.
- Destructive or irreversible actions (delete, cancel, pay, submit final) ask for confirmation that names the thing, or offer undo.
- Session expiry: does the user lose work? Are they returned to the same place after logging in again?
- Can the user retry without starting over?

## 6. Empty, first-use and edge states
- Lists and dashboards have empty states that explain what goes here and how to add the first item.
- First-time users get enough guidance to start (onboarding, hints, sample data, clear primary action).
- Long lists: search, filter, sort and pagination exist where the data can grow.
- Extreme content: very long names, zero/one/many items, missing optional data — does the flow still make sense?
- Time-based rules (deadlines, cut-offs, time zones) are shown to the user before they act, not only enforced after.

## 7. Consistency and conventions
- The same action is named and placed the same way everywhere (Save vs Submit vs Update; primary button on the same side).
- Patterns match platform conventions (links look and act like links, Esc closes dialogs, Enter submits forms).
- Terminology matches the users' language and the requirements, consistently across screens.
- Dates, times, currency and numbers use one format suited to the audience/locale.

## 8. Accessibility of interaction
- Every interactive element is reachable and operable by keyboard, in a logical tab order.
- Focus moves sensibly: into a dialog when it opens, back to the trigger when it closes, to the error summary or first invalid field on failed submit.
- Clickable things are buttons/links, not `div onClick` without role and key handling.
- Icon-only buttons have accessible names; status messages are announced (`aria-live`).
- Nothing depends on hover alone (touch users can't hover).
- Timeouts warn the user and allow extension.

## 9. Roles, permissions and multi-device
- Each role sees only what it can use; hidden or disabled actions explain why when that would help.
- What happens when a user lacks permission mid-flow (e.g. status changed by someone else)?
- Concurrent edits: does the user find out if the data changed under them?
- If the product is used on mobile/offline, do the key journeys work there (and is offline state shown)?

## 10. Heuristic sweep (Nielsen's 10)
Finish with a quick pass: visibility of system status · match with the real world · user control and freedom · consistency and standards · error prevention · recognition rather than recall · flexibility and efficiency · aesthetic and minimalist design · help users recognise, diagnose and recover from errors · help and documentation. Cite the heuristic in a finding when it helps explain why something matters.

## 11. Where to look in code
- Routes: `react-router` `<Route>`/`createBrowserRouter`, Next.js `app/` or `pages/`, Vue router files.
- Navigation: layout/header/sidebar components, `navigate(`, `useNavigate`, `<Link`, `redirect`.
- Failure branches: `grep -rnE "catch|\.catch\(|onError|isError|status ===? 4|status ===? 5"` and check what the user sees in each.
- Silent failures: `catch` blocks that only `console.*` or do nothing.
- Confirmations: `grep -rniE "delete|remove|cancel"` and check for a confirm step.
- Empty states: list renderers — what renders when the array is empty?
- Keyboard: `onClick` on non-interactive elements: `grep -rnE "<(div|span)[^>]*onClick"`.
