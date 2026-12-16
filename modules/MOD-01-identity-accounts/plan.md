# MOD-01 IAM — Identity & Accounts: Build Plan

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) (core foundation `CORE-T-nn`, build order) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

Phone + OTP sign-up and login, one role per account, server sessions, `auth()` and `guard()` middleware used by every other module, staff account creation and deactivation by ops. Also stores the identity keys MOD-04 uses for "one trial per person".

This plan adds no requirements. Each task traces to the spec (`IAM-WF`, `-RL`, `-AC`, `-SEC`) or the design.

## 2. Prerequisites

| Needs | Why |
|---|---|
| CORE-T-01 to CORE-T-07, CORE-T-13 | Server scaffold, db and migrations, clock, settings, errors, bus, scheduler, test harness |
| CORE-T-11 | `core/notify.js` (OTP "sent" to the server log in dev) |
| CORE-T-14 | Web scaffold with route areas and auth context |

No other module. Every later module depends on this one.

## 3. Build Order

1. Schema → 2. OTP and sessions → 3. Middleware → 4. Sign-up / login / logout → 5. Admin users → 6. Screens → 7. Rider logout warning (finished with MOD-08).

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| IAM-T-01 | Migration `001_iam.sql`: `user`, `otp_challenge`, `session`, `identity_key` with indexes and CHECKs as in design 4 | `server/migrations/001_iam.sql` | design 4 | CORE-T-02 |
| IAM-T-02 | `ROLE_APP` constant (SUBSCRIBER→CUSTOMER, COOK→COOK, RIDER→RIDER, OPS→OPS, FINANCE→OPS) and phone normaliser to E.164 | `modules/iam/roles.js`, `core/phone.js` | IAM-RL-01 | — |
| IAM-T-03 | Repo: user, challenge, session, identity_key queries | `modules/iam/repo.js` | design 4 | IAM-T-01 |
| IAM-T-04 | OTP service: create challenge (6 digits, SHA-256 hash with id, `iam.otpTtlSeconds = 300`), verify (expiry, max 5 attempts, single use), send through `notify` (dev: log) | `modules/iam/otp.js` | IAM-SEC-04, Q-36 default | IAM-T-03 |
| IAM-T-05 | Session service: random 32-byte token, store SHA-256 hash, expiry 30 days (customer, cook, rider) or 12 h (ops, finance), end session with reason | `modules/iam/session.js` | IAM-SEC-05 | IAM-T-03 |
| IAM-T-06 | `auth()` middleware: hash token, load live session + active user, refuse DEACTIVATED, throttle `last_seen_at` to once a minute, set `req.user = {id, role, app}` | `core/auth.js` | IAM-SEC-01 | IAM-T-05 |
| IAM-T-07 | `guard(...roles)` middleware: 403 `FORBIDDEN` when role not listed | `core/auth.js` | IAM-SEC-02, IAM-RL-01 | IAM-T-06 |
| IAM-T-08 | `POST /auth/otp`: SIGNUP on an existing phone → 409 `DUPLICATE`; LOGIN on unknown or deactivated phone → same generic reply, no code sent | `modules/iam/routes.js`, `service.js` | IAM-WF-01, IAM-WF-03, IAM-AC-02 | IAM-T-04 |
| IAM-T-09 | `POST /auth/signup`: one transaction verifies code, creates SUBSCRIBER user, `PHONE` and `DEVICE` identity keys, CUSTOMER session; publish `user.created` | `service.js` | IAM-WF-01, IAM-AC-01 | IAM-T-04, IAM-T-05 |
| IAM-T-10 | `POST /auth/login`: checks in order (challenge, attempts, code, ACTIVE, `ROLE_APP[role] === app`), creates session, adds new `DEVICE` key | `service.js` | IAM-WF-03, IAM-AC-03 | IAM-T-04, IAM-T-05 |
| IAM-T-11 | `POST /auth/logout`, `GET /me`, `PATCH /me` (name, email) | `routes.js` | IAM-WF-04 | IAM-T-06 |
| IAM-T-12 | `POST /admin/users` (OPS): roles COOK, RIDER, OPS, FINANCE only; publish `user.created` after commit; MOD-02 (COOK-T-03) listens and creates the empty `cook_profile` | `routes.js`, `service.js` | IAM-WF-02, Q-37 default | IAM-T-07 |
| IAM-T-13 | `GET /admin/users` (OPS, FINANCE) with `role`, `status`, `q` filters and cursor paging | `routes.js` | IAM-WF-05 step 3 | IAM-T-07 |
| IAM-T-14 | `POST /admin/users/:id/deactivate`: one transaction sets status and ends all sessions (`DEACTIVATED`); publish `user.deactivated` after commit; never delete records | `service.js` | IAM-WF-05, IAM-AC-04, IAM-SEC-05 | IAM-T-05 |
| IAM-T-15 | `POST /admin/users/:id/sessions/revoke` (OPS): end all sessions (`OPS_REVOKED`) | `service.js` | IAM-SEC-07, Q-59 default | IAM-T-05 |
| IAM-T-16 | Seed: first OPS user, 1 FINANCE, 3 COOK, 2 RIDER, 10 SUBSCRIBER accounts | `server/seed/iam.js` | Q-37 default | IAM-T-12 |
| IAM-T-17 | Screens IAM-S01, S02, S03: phone entry, code entry (resend after 30 s), sign-up name; redirect to role area after login | `web/src/shared/auth/` | IAM-WF-01, IAM-WF-03 | CORE-T-14 |
| IAM-T-18 | Screens IAM-S04, S05, S06: users list, add user, user detail with Deactivate and End sessions | `web/src/ops/users/` | IAM-WF-02, IAM-WF-05 | IAM-T-12 – T-15 |
| IAM-T-19 | Screen IAM-S07: rider logout warning that reads the IndexedDB queue count; logout never clears the queue | `web/src/rider/` | IAM-WF-04, IAM-AC-05 | DLV-T-14, DLV-T-17 |
| IAM-T-20 | Tests in `iam.test.js` (Section 5) | `modules/iam/iam.test.js` | IAM-AC-01 – AC-05 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| IAM-AC-01 | Sign up with OTP → token works on `GET /me`, app CUSTOMER | IAM-T-09 |
| IAM-AC-02 | `POST /auth/otp` SIGNUP for an existing phone → 409 | IAM-T-08 |
| IAM-AC-03 | Each role logging in to each wrong app → 403; a COOK token on a RIDER route → 403 | IAM-T-07, T-10 |
| IAM-AC-04 | Deactivate → login refused and the old token gets 401; ops can still read the user and their records | IAM-T-14 |
| IAM-AC-05 | Web test: 2 queued rider actions → warning shown on logout; after re-login the queue is intact and syncs | IAM-T-19 |

Extra unit tests: OTP expiry at exactly `expires_at`, 6th attempt refused, a used code refused; session past `expires_at` gets 401.

## 6. Settings and Seed

| Key | Default |
|---|---|
| `iam.otpTtlSeconds` | 300 |

Seed: IAM-T-16.

## 7. Open Items Affecting the Build

| Q | Effect | Built as |
|---|---|---|
| Q-36 | Login method | Phone + OTP; SMS provider not chosen, so OTP goes to the server log |
| Q-37 | Who creates staff accounts | OPS only |
| Q-38 | Several roles | One role per account, unique phone |
| Q-58, IAM-SEC-03, -06, -09 | 2FA, rate limit, audit log | Out of scope (DESIGN.md Section 8); `created_by`, `deactivated_by` still recorded |

## 8. Done When

- All IAM-AC tests pass.
- Every route in later modules can use `auth()` and `guard()`.
- `user.created` and `user.deactivated` are published after commit.
