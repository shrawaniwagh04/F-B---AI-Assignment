# MOD-01 IAM — Identity & Accounts: Task List

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 1 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 20 build tasks · 5 acceptance tests |
| Status | Slot 1 built (19 / 20); IAM-T-19 and IAM-AC-05 finish in slot 8 |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema → 2. OTP and sessions → 3. Middleware → 4. Sign-up / login / logout → 5. Admin users → 6. Screens → 7. Rider logout warning (finished with MOD-08).

**Built in another slot:** IAM-T-19 (slot 8, with DLV).

## 2. Tasks

- [x] **IAM-T-01** Migration `001_iam.sql`: `user`, `otp_challenge`, `session`, `identity_key` with indexes and CHECKs as in design 4 — needs CORE-T-02
- [x] **IAM-T-02** `ROLE_APP` constant (SUBSCRIBER→CUSTOMER, COOK→COOK, RIDER→RIDER, OPS→OPS, FINANCE→OPS) and phone normaliser to E.164
- [x] **IAM-T-03** Repo: user, challenge, session, identity_key queries — needs IAM-T-01
- [x] **IAM-T-04** OTP service: create challenge (6 digits, SHA-256 hash with id, `iam.otpTtlSeconds = 300`), verify (expiry, max 5 attempts, single use), send through `notify` (dev: log) — needs IAM-T-03
- [x] **IAM-T-05** Session service: random 32-byte token, store SHA-256 hash, expiry 30 days (customer, cook, rider) or 12 h (ops, finance), end session with reason — needs IAM-T-03
- [x] **IAM-T-06** `auth()` middleware: hash token, load live session + active user, refuse DEACTIVATED, throttle `last_seen_at` to once a minute, set `req.user = {id, role, app}` — needs IAM-T-05
- [x] **IAM-T-07** `guard(...roles)` middleware: 403 `FORBIDDEN` when role not listed — needs IAM-T-06
- [x] **IAM-T-08** `POST /auth/otp`: SIGNUP on an existing phone → 409 `DUPLICATE`; LOGIN on unknown or deactivated phone → same generic reply, no code sent — needs IAM-T-04
- [x] **IAM-T-09** `POST /auth/signup`: one transaction verifies code, creates SUBSCRIBER user, `PHONE` and `DEVICE` identity keys, CUSTOMER session; publish `user.created` — needs IAM-T-04, IAM-T-05
- [x] **IAM-T-10** `POST /auth/login`: checks in order (challenge, attempts, code, ACTIVE, `ROLE_APP[role] === app`), creates session, adds new `DEVICE` key — needs IAM-T-04, IAM-T-05
- [x] **IAM-T-11** `POST /auth/logout`, `GET /me`, `PATCH /me` (name, email) — needs IAM-T-06
- [x] **IAM-T-12** `POST /admin/users` (OPS): roles COOK, RIDER, OPS, FINANCE only; publish `user.created` after commit; MOD-02 (COOK-T-03) listens and creates the empty `cook_profile` — needs IAM-T-07
- [x] **IAM-T-13** `GET /admin/users` (OPS, FINANCE) with `role`, `status`, `q` filters and cursor paging — needs IAM-T-07
- [x] **IAM-T-14** `POST /admin/users/:id/deactivate`: one transaction sets status and ends all sessions (`DEACTIVATED`); publish `user.deactivated` after commit; never delete records — needs IAM-T-05
- [x] **IAM-T-15** `POST /admin/users/:id/sessions/revoke` (OPS): end all sessions (`OPS_REVOKED`) — needs IAM-T-05
- [x] **IAM-T-16** Seed: first OPS user, 1 FINANCE, 3 COOK, 2 RIDER, 10 SUBSCRIBER accounts — needs IAM-T-12
- [x] **IAM-T-17** Screens IAM-S01, S02, S03: phone entry, code entry (resend after 30 s), sign-up name; redirect to role area after login — needs CORE-T-14
- [x] **IAM-T-18** Screens IAM-S04, S05, S06: users list, add user, user detail with Deactivate and End sessions — needs IAM-T-12 – T-15
- [ ] **IAM-T-19** *(build in slot 8 with DLV)* Screen IAM-S07: rider logout warning that reads the IndexedDB queue count; logout never clears the queue — needs DLV-T-14, DLV-T-17
- [x] **IAM-T-20** Tests in `iam.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/iam/iam.test.js` unless the task says otherwise.

- [x] **IAM-AC-01** Sign up with OTP → token works on `GET /me`, app CUSTOMER (IAM-T-09)
- [x] **IAM-AC-02** `POST /auth/otp` SIGNUP for an existing phone → 409 (IAM-T-08)
- [x] **IAM-AC-03** Each role logging in to each wrong app → 403; a COOK token on a RIDER route → 403 (IAM-T-07, T-10)
- [x] **IAM-AC-04** Deactivate → login refused and the old token gets 401; ops can still read the user and their records (IAM-T-14)
- [ ] **IAM-AC-05** Web test: 2 queued rider actions → warning shown on logout; after re-login the queue is intact and syncs (IAM-T-19)

## 4. Done When

- [ ] All IAM-AC tests pass.
- [x] Every route in later modules can use `auth()` and `guard()`.
- [x] `user.created` and `user.deactivated` are published after commit.
