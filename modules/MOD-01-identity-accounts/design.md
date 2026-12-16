# MOD-01 IAM — Identity & Accounts: Design

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Spec | [`spec.md`](spec.md) |
| Shared design | [`../DESIGN.md`](../DESIGN.md) (read first) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Summary

Accounts with exactly one role, phone + OTP login, server sessions, role-gated route areas, deactivation that ends sessions but keeps records. Also stores the identity keys MOD-04 uses for "one trial per person".

## 2. Spec Deltas (v0.3)

None of D-08 to D-22 changes this module. The spec's open questions are covered by interim defaults (Section 3).

## 3. Interim Defaults

| Q | Default |
|---|---|
| Q-36 | Phone number + 6-digit OTP. OTP valid 5 minutes, single use, 5 wrong tries ends it. Dev: OTP printed to the server log; an SMS sender plugs into `core/notify.js` later |
| Q-37 | `OPS` users create `COOK`, `RIDER`, `OPS` and `FINANCE` accounts and can deactivate any account. First ops user from the seed script |
| Q-38 | One role per account. The same phone number cannot hold two accounts |
| Q-30 | `FINANCE` uses the Ops app (`/ops`), finance screens only |
| Q-07 | Identity keys stored: phone (normalised E.164) and device id (SHA-256 hash). See MOD-04 |
| Q-59 | Ops can end all sessions of a user |
| Q-54 | No browsing without login |

## 4. Data Model

```sql
CREATE TABLE user (
  id            INTEGER PRIMARY KEY,
  role          TEXT NOT NULL CHECK (role IN ('SUBSCRIBER','COOK','RIDER','OPS','FINANCE')),
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL UNIQUE,          -- E.164, e.g. +919812345678 (login identifier)
  email         TEXT,
  status        TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','DEACTIVATED')),
  created_at    TEXT NOT NULL,
  created_by    INTEGER REFERENCES user(id),   -- NULL for self sign-up
  deactivated_at TEXT,
  deactivated_by INTEGER REFERENCES user(id)
);

CREATE TABLE otp_challenge (
  id            INTEGER PRIMARY KEY,
  phone         TEXT NOT NULL,
  purpose       TEXT NOT NULL CHECK (purpose IN ('SIGNUP','LOGIN')),
  code_hash     TEXT NOT NULL,                 -- SHA-256(code + id)
  expires_at    TEXT NOT NULL,
  attempts      INTEGER NOT NULL DEFAULT 0,
  consumed_at   TEXT,
  created_at    TEXT NOT NULL
);
CREATE INDEX otp_phone ON otp_challenge(phone, created_at);

CREATE TABLE session (
  id            INTEGER PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES user(id),
  token_hash    TEXT NOT NULL UNIQUE,          -- SHA-256 of the bearer token
  app           TEXT NOT NULL CHECK (app IN ('CUSTOMER','COOK','RIDER','OPS')),
  device_id_hash TEXT,
  created_at    TEXT NOT NULL,
  last_seen_at  TEXT NOT NULL,
  expires_at    TEXT NOT NULL,
  ended_at      TEXT,
  end_reason    TEXT                           -- LOGOUT | DEACTIVATED | OPS_REVOKED | EXPIRED
);
CREATE INDEX session_user ON session(user_id) WHERE ended_at IS NULL;

CREATE TABLE identity_key (                    -- used by MOD-04 trial check
  id            INTEGER PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES user(id),
  kind          TEXT NOT NULL CHECK (kind IN ('PHONE','DEVICE','PAYMENT')),
  value_hash    TEXT NOT NULL,                 -- SHA-256 of normalised value
  created_at    TEXT NOT NULL,
  UNIQUE (user_id, kind, value_hash)
);
CREATE INDEX identity_key_lookup ON identity_key(kind, value_hash);
```

The `trialIdentityKey` field in the spec becomes the `identity_key` table, because a person can have several keys (phone, devices, payment token).

**Role → app map** (code constant, not a setting):

| Role | App | Route area |
|---|---|---|
| SUBSCRIBER | CUSTOMER | `/customer` |
| COOK | COOK | `/cook` |
| RIDER | RIDER | `/rider` |
| OPS | OPS | `/ops` (all screens) |
| FINANCE | OPS | `/ops` (finance screens only) |

## 5. Logic

### 5.1 Sign-up (IAM-WF-01)
1. `POST /auth/otp` with `{ phone, purpose: "SIGNUP" }`. If a user with that phone exists → `409 DUPLICATE` with `"Account exists, please log in"` (IAM-AC-02).
2. Create `otp_challenge`; send code.
3. `POST /auth/signup` with `{ challengeId, code, name, deviceId }`. In one transaction: verify the challenge, create `user` (role `SUBSCRIBER`), insert `identity_key` rows for `PHONE` and `DEVICE`, create `session` (app `CUSTOMER`).
4. Response: `{ token, user }`.

### 5.2 Login (IAM-WF-03)
1. `POST /auth/otp` with `{ phone, purpose: "LOGIN", app }`. Unknown phone or `DEACTIVATED` → same generic reply (no account enumeration); no code is sent.
2. `POST /auth/login` with `{ challengeId, code, app, deviceId }`.
3. Checks, in order: challenge valid and not expired, attempts < 5, code matches → user `ACTIVE` → `ROLE_APP[user.role] === app` else `403 FORBIDDEN "This account cannot use this app"` (IAM-AC-03).
4. Create session: random 32-byte token, store hash, `expires_at = now + 30 days` (customer, cook, rider) or `12 hours` (ops, finance). Add a `DEVICE` identity key if new.

### 5.3 Request authentication (middleware)
`auth()` hashes the bearer token, loads the session where `ended_at IS NULL AND expires_at > now`, joins the user, refuses if the user is `DEACTIVATED`, updates `last_seen_at` at most once a minute, and sets `req.user = { id, role, app }`.
`guard(...roles)` refuses with 403 if `req.user.role` is not listed. Each route declares its guard.

### 5.4 Logout (IAM-WF-04)
`POST /auth/logout` ends the current session. The **rider app** checks its IndexedDB queue first; if anything is unsynced it shows a warning and the rider can still log out. The queue is **not** cleared on logout; it syncs at the next rider login on that phone, and the server accepts the actions only if they belong to that rider's run (DLV design 5.4). (IAM-AC-05)

### 5.5 Create staff account (IAM-WF-02)
`POST /admin/users` (OPS only) with `{ role, name, phone }`. Role must be `COOK`, `RIDER`, `OPS` or `FINANCE`. For `COOK`, MOD-02 listens to `user.created` (published after commit, DESIGN.md 6.1) and creates an empty `cook_profile` (status `INACTIVE` until the cook completes it). The listener does nothing if the profile exists; if it did not run, the profile is created the first time the cook opens it. (Decided 2026-12-16, resolving review finding SC-01.)

### 5.6 Deactivate (IAM-WF-05)
`POST /admin/users/:id/deactivate` (OPS only). One transaction: set status, end all sessions with reason `DEACTIVATED`. Then publish `user.deactivated`. Records are never deleted (IAM-AC-04).
For a cook with future meals (IAM-EC-03), MOD-07 subscribes to `user.deactivated` and runs backup for every future working day on which the cook has meals, as if they had reported unavailability.

## 6. API

| Method & path | Roles | Body / query | Result |
|---|---|---|---|
| `POST /auth/otp` | public | `{ phone, purpose, app? }` | `{ challengeId }` |
| `POST /auth/signup` | public | `{ challengeId, code, name, deviceId }` | `{ token, user }` |
| `POST /auth/login` | public | `{ challengeId, code, app, deviceId }` | `{ token, user }` |
| `POST /auth/logout` | any | — | 204 |
| `GET /me` | any | — | `{ id, role, name, phone, app }` |
| `PATCH /me` | any | `{ name?, email? }` | user |
| `POST /admin/users` | OPS | `{ role, name, phone }` | user |
| `GET /admin/users` | OPS, FINANCE | `?role=&status=&q=` | list |
| `POST /admin/users/:id/deactivate` | OPS | `{ reason }` | user |
| `POST /admin/users/:id/sessions/revoke` | OPS | — | `{ ended: n }` |

## 7. Events and Jobs

| Event | When |
|---|---|
| `user.created` | Any account created (MOD-02 listens for COOK) |
| `user.deactivated` | Deactivation (MOD-07 listens for COOK) |

Job: none. Expired sessions are simply ignored by the middleware.

## 8. Screens

| ID | App | Screen | Contents |
|---|---|---|---|
| IAM-S01 | All | Phone entry | Phone field, "Send code" |
| IAM-S02 | All | Code entry | 6-digit field, resend after 30 s, error text |
| IAM-S03 | Customer | Sign-up details | Name (after code) |
| IAM-S04 | Ops | Users list | Filter by role/status, search by name or phone, "Add user" |
| IAM-S05 | Ops | Add user | Role, name, phone |
| IAM-S06 | Ops | User detail | Status, sessions, Deactivate, End sessions |
| IAM-S07 | Rider | Logout warning | "3 deliveries are not yet sent. They stay on this phone and send when you log in again." |

## 9. Security

| Spec control | Design |
|---|---|
| IAM-SEC-01, -02 | `auth()` and `guard()` on every route except `/auth/*` |
| IAM-SEC-04 | OTP stored only as hash, 5-minute life, single use, 5 tries |
| IAM-SEC-05 | Session expiry; deactivation ends all sessions in the same transaction |
| IAM-SEC-07 | `sessions/revoke` endpoint |
| IAM-SEC-08 | `identity_key` holds hashes only; `PAYMENT` holds the gateway's token fingerprint hash |
| IAM-SEC-03, -06, -09 | Out of this design (essentials only, DESIGN.md Section 8). `created_by` / `deactivated_by` are still recorded |

## 10. Acceptance Criteria → Tests

| AC | Test (`iam.test.js`) |
|---|---|
| IAM-AC-01 | Sign up with OTP → token works on `GET /me` with app CUSTOMER |
| IAM-AC-02 | `POST /auth/otp` SIGNUP for an existing phone → 409 |
| IAM-AC-03 | For each role, login to each wrong app → 403; route guard refuses a COOK token on `/rider/*` routes |
| IAM-AC-04 | Deactivate → login refused and existing token gets 401; ops `GET /admin/users/:id` and the user's meals/ledger still return |
| IAM-AC-05 | Web test: rider queue with 2 items → logout shows warning; after re-login the queue is intact and syncs |

## 11. Open Items

Q-36, Q-37, Q-38, Q-59 use defaults (DESIGN.md Section 9). SMS provider for OTP not chosen.
