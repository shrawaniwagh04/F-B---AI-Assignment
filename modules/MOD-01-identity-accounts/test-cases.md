# MOD-01 IAM — Identity & Accounts: Test Cases

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Sources | [`spec.md`](spec.md) Sections 5, 7, 8, 11 · [`design.md`](design.md) Sections 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/iam/iam.test.js`; web test for IAM-TC-10 |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper |
| Status | Draft, written before code |

## 1. Conventions

- **ID:** `IAM-TC-nn`. **Traces** names the AC, rule, edge case, security control or interim default the case checks. A case adds no new requirement.
- **Type:** `API` (HTTP through the app), `Unit` (service or helper), `Web` (browser test), `Conc` (two SQLite connections).
- **Priority:** P1 = acceptance criterion; P2 = rule, edge case or security control; P3 = interim default (changes if the client answers the Q).
- Cases marked **Until Q-xx** test the interim default in `DESIGN.md` Section 9, not a client requirement.
- All times use the fake clock. Paths are under `/api/v1`.

## 2. Test Data

| Name | Setup |
|---|---|
| `ops1` | Seeded `OPS` user, phone `+919800000001` |
| `sub1` | `SUBSCRIBER`, phone `+919800000010`, device `dev-A` |
| `cook1`, `rider1`, `fin1` | One user of each role, created by `ops1` |
| OTP | Read from the server log stub (`core/notify.js`) |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| IAM-TC-01 | New subscriber signs up and logs in | IAM-AC-01, IAM-WF-01 | API | P1 | Phone `+919800000020` unknown | 1. `POST /auth/otp {phone, purpose:SIGNUP}` 2. `POST /auth/signup {challengeId, code, name, deviceId}` 3. `GET /me` with the token | 1 returns `challengeId`. 2 returns `token` and user with role `SUBSCRIBER`, status `ACTIVE`. 3 returns 200 with `app: CUSTOMER` |
| IAM-TC-02 | Sign-up with an existing phone is refused | IAM-AC-02, IAM-WF-01 step 4 | API | P1 | `sub1` exists | `POST /auth/otp {phone: sub1.phone, purpose:SIGNUP}` | 409, error code for conflict; no OTP sent; no second user row |
| IAM-TC-03 | Each role refused on every wrong app | IAM-AC-03, IAM-RL-01, IAM-WF-03 step 3 | API | P1 | One user per role | For each role × app pair not allowed (table in spec Section 4), `POST /auth/login {app}` | 403 for every wrong pair; 200 for the right pair. `FINANCE` allowed only on `OPS` app (Until Q-30) |
| IAM-TC-04 | Token of one role refused on another role's routes | IAM-AC-03, IAM-SEC-02 | API | P1 | `cook1` logged in | Call a `guard('RIDER')` route and a `guard('OPS')` route with the cook token | 403 on both; no data returned |
| IAM-TC-05 | Deactivated user cannot log in | IAM-AC-04, IAM-WF-05 | API | P1 | `sub1` logged in, has a subscription and meals | 1. `ops1`: `POST /admin/users/:id/deactivate {reason}` 2. `sub1` old token: `GET /me` 3. `sub1` requests login OTP and logs in | 1 returns status `DEACTIVATED`. 2 returns 401. 3 login refused |
| IAM-TC-06 | Deactivated user's records stay visible | IAM-AC-04, IAM-WF-05 step 3 | API | P1 | As IAM-TC-05 after step 1 | `ops1`: `GET /admin/users/:id`; ops meal list for the user; `fin1`: ledger for the user | All return 200 with the past records unchanged |
| IAM-TC-07 | Rider warned at logout with unsynced actions; queue kept | IAM-AC-05, IAM-WF-04, IAM-EC-02 | Web | P1 | `rider1` in PWA offline with 2 queued actions | 1. Tap logout 2. Confirm 3. Log in again online | 1 shows warning naming 2 unsynced actions. 3 IndexedDB queue still has 2 items; they sync and the server records both |

### 3.2 Workflows, rules and edge cases

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| IAM-TC-08 | Ops creates staff accounts | IAM-WF-02, Until Q-37 | API | P2 | `ops1` logged in | `POST /admin/users` for each of `COOK`, `RIDER`, `OPS`, `FINANCE` | 201 each, status `ACTIVE`, `created_by = ops1` |
| IAM-TC-09 | Non-ops cannot create accounts | IAM-WF-02, IAM-SEC-02, Until Q-37 | API | P2 | `fin1`, `cook1`, `sub1` tokens | `POST /admin/users` with each token | 403 each; no user created |
| IAM-TC-10 | Cook account is linked to a cook profile | IAM-WF-02 step 3 | API | P2 | `ops1` creates a `COOK` | Read the cook profile for the new user (MOD-02) | A profile row exists for the user |
| IAM-TC-11 | Logout ends only that session | IAM-WF-04 | API | P2 | `sub1` logged in on two devices | `POST /auth/logout` with token A; `GET /me` with A and B | 204; A gets 401; B still 200 |
| IAM-TC-12 | Deactivating a cook with active subscribers starts unavailability | IAM-EC-03 | API | P2 | `cook1` has future meals | Deactivate `cook1` | `user.deactivated` published after commit; MOD-07 treats the cook as unavailable (checked in BKP tests) |
| IAM-TC-13 | One role per account; phone cannot hold two accounts | Until Q-38 | API | P3 | `cook1` exists | `ops1`: `POST /admin/users {role: RIDER, phone: cook1.phone}`; sign-up as subscriber with `cook1.phone` | 409 both |
| IAM-TC-14 | Phone stored in E.164; device id stored hashed | IAM-SEC-08, Until Q-07 | Unit | P3 | — | Sign up with `98000 00030` and device `dev-X` | Stored phone `+919800000030`; stored device key is SHA-256 of `dev-X`, never the raw id |

### 3.3 OTP and session

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| IAM-TC-15 | OTP refused at exactly its expiry | IAM-SEC-04, Until Q-36 (`iam.otpTtlSeconds`) | Unit | P2 | OTP issued at T | Set clock to T + 300 s; submit right code | Refused as expired. At T + 299 s the code is accepted |
| IAM-TC-16 | OTP is single use | IAM-SEC-04 | Unit | P2 | Code used for login once | Submit the same code again | Refused |
| IAM-TC-17 | Sixth attempt refused after 5 wrong codes | IAM-SEC-04, Until Q-36 | Unit | P2 | OTP issued | 5 wrong codes, then the right code | Right code refused; challenge ended |
| IAM-TC-18 | Expired session gets 401 | IAM-SEC-05 | API | P2 | Token issued | Move clock past `expires_at`; `GET /me` | 401 |
| IAM-TC-19 | Deactivation ends all sessions at once | IAM-SEC-05 | API | P2 | `rider1` logged in on 2 devices | Deactivate `rider1`; call `GET /me` with both tokens | 401 for both |
| IAM-TC-20 | Ops revokes all sessions of a user | IAM-SEC-07, Until Q-59 | API | P3 | `rider1` logged in on 2 devices | `POST /admin/users/:id/sessions/revoke` | `{ended: 2}`; both tokens 401; account still `ACTIVE` and can log in again |
| IAM-TC-21 | Unauthenticated calls refused except sign-up and login | IAM-SEC-01, Until Q-54 | API | P2 | — | Call `GET /me` and a cook search route with no token; call `POST /auth/otp` with no token | 401 for the first two; 200 for OTP |
| IAM-TC-22 | Changing the setting changes OTP life | Until Q-36 | Unit | P3 | Set `iam.otpTtlSeconds = 60` | Submit code at T + 61 s | Refused as expired |

### 3.4 Events

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| IAM-TC-23 | `user.created` and `user.deactivated` published after commit | plan Section 8 | Unit | P2 | Create then deactivate a user; also force the deactivate transaction to fail | Events received once each on success; none when the transaction rolls back |

## 4. Coverage

| AC | Test cases |
|---|---|
| IAM-AC-01 | IAM-TC-01 |
| IAM-AC-02 | IAM-TC-02 |
| IAM-AC-03 | IAM-TC-03, IAM-TC-04 |
| IAM-AC-04 | IAM-TC-05, IAM-TC-06 |
| IAM-AC-05 | IAM-TC-07 |

## 5. Not Tested

| Item | Why |
|---|---|
| IAM-SEC-03 rate limiting and lockout | Out of scope (DESIGN.md Section 8) |
| IAM-SEC-06 two-factor login (Q-58) | Out of scope |
| IAM-SEC-09 audit log | Out of scope; only `created_by` and `deactivated_by` are checked (IAM-TC-08) |
| SMS delivery | No provider chosen (Q-36); OTP read from the log stub |
