# MOD-04 PRM — Trial & Referral: Test Cases

| Field | Value |
|---|---|
| Module | MOD-04 · Code `PRM` |
| Sources | [`spec.md`](spec.md) Sections 4, 6, 7, 8, 11 · [`design.md`](design.md) Sections 3, 6, 10 · [`plan.md`](plan.md) Section 5 |
| Test file | `server/src/modules/prm/prm.test.js` |
| Harness | CORE-T-13: fresh database per file, fake clock, HTTP helper, factories, login helper; mock payment gateway |
| Status | Draft, written before code |

## 1. Conventions

Same as [`MOD-01 test-cases.md`](../MOD-01-identity-accounts/test-cases.md) Section 1: `PRM-TC-nn`; types `API`, `Unit`, `Web`, `Conc`; P1 = AC, P2 = rule / edge case / security, P3 = interim default (**Until Q-xx**). No v0.3 decision settles Q-06, Q-07 or Q-08, so most cases here are P3 and change if the client answers them.

## 2. Test Data

| Name | Setup |
|---|---|
| `new1` | New `SUBSCRIBER`, phone P1, device D1, no trial, no subscription |
| `new2` | New `SUBSCRIBER`, phone P2, device D1 (same device as `new1`) |
| `new3` | New `SUBSCRIBER`, phone P3, device D3, same address as `new1` |
| `paid1` | `SUBSCRIBER` with an active paid subscription |
| `ref1` | `SUBSCRIBER` with referral code `R1`, device D9 |
| `cook1` | `ACTIVE`, start 09:00, capacity 10, price ₹100 |
| `cookFull` | `ACTIVE`, capacity 1, full on the trial date |
| Clock | Wednesday 2026-12-16 10:00 IST; trial date Thursday 2026-12-17 |

## 3. Test Cases

### 3.1 Acceptance criteria

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| PRM-TC-01 | New customer starts a free trial | PRM-AC-01, PRM-WF-01, Until Q-06 | API | P1 | — | 1. `new1`: `GET /trial/eligibility` 2. `POST /trials {cookId: cook1, date: 2026-12-17, addressId}` | 1 `{eligible: true}`. 2 creates a trial and exactly 1 meal; no payment asked |
| PRM-TC-02 | Trial record written when granted | PRM-WF-01 step 5 | API | P1 | After PRM-TC-01 | Read `trial_record` | Row exists now (not at end) with phone and hashed device keys |
| PRM-TC-03 | Same account refused a second trial | PRM-AC-02, PRM-RL-01 | API | P1 | `new1` has a trial | `POST /trials` again | 422 `TRIAL_USED`; no meal created |
| PRM-TC-04 | New account on the same device refused | PRM-AC-03, PRM-EC-01, Until Q-07 | API | P1 | `new1` has a trial | `new2`: `POST /trials` | 422 `TRIAL_USED_BY_SAME_PERSON`; refusal row written with matched key kind `DEVICE` |
| PRM-TC-05 | Trial meal on cook's list and uses capacity | PRM-AC-04, PRM-RL-02, PRM-WF-01 step 4 | API | P1 | After PRM-TC-01 | `cook1` reads the 2026-12-17 list; read committed count | Trial meal listed; committed count up by 1 |
| PRM-TC-06 | Referral tracked to reward and ledger | PRM-AC-05, PRM-WF-03, PRM-RL-03, Until Q-08 | API | P1 | `ref1` code `R1` | 1. New user signs up with `R1` 2. Buys a paid subscription; gateway success 3. Read referral and ledger | 1 referral `PENDING`. 3 referral `REWARDED`; one `REFERRAL_REWARD` ledger entry of 10000 paise to `ref1`; referee gets nothing |

### 3.2 Rules, edge cases and defaults

| ID | Title | Traces | Type | Pri | Preconditions | Steps | Expected |
|---|---|---|---|---|---|---|---|
| PRM-TC-07 | Same address alone does not block | PRM-EC-02, Until Q-07 | API | P3 | `new1` has a trial | `new3` (same address, other phone and device): `POST /trials` | Trial granted |
| PRM-TC-08 | Paying subscriber refused a trial | PRM-EC-03 | API | P2 | — | `paid1`: `GET /trial/eligibility`, `POST /trials` | `eligible: false`; 422 |
| PRM-TC-09 | Trial refused when cook is full | PRM-EC-05 | API | P2 | — | `new1`: `POST /trials {cookId: cookFull}` | 409 capacity; no trial record written, so `new1` can still try another cook |
| PRM-TC-10 | Trial date past its cut-off refused | Until Q-06 | API | P3 | Clock 2026-12-17 08:45 IST | `POST /trials {date: 2026-12-17}` | 409 cut-off passed |
| PRM-TC-11 | Trial more than 14 days ahead refused | Until Q-06 (`prm.trialMaxDaysAhead`) | API | P3 | — | `date` 15 days ahead | 400 |
| PRM-TC-12 | Trial on a weekend refused | D-16 | API | P2 | — | `date` = Saturday 2026-12-19 | 400 not a working day |
| PRM-TC-13 | Dabba pays the cook for a trial meal | Until Q-06 | Unit | P3 | Trial meal delivered | Read ledger for the meal | Cook earning 10000 paise, borne by Dabba; subscriber charged 0 |
| PRM-TC-14 | Parallel trials on the same device | PRM-RL-01, design extra | Conc | P2 | `new1`, `new2` share D1, no trials | Both `POST /trials` at once on separate connections | Exactly one trial; the other 422 |
| PRM-TC-15 | Self-referral via shared device rejected | PRM-EC-04, Until Q-42 | API | P3 | New user on device D9 (same as `ref1`) | Sign up with `R1`, buy paid subscription | Referral `REJECTED`; no reward entry |
| PRM-TC-16 | One referral per friend | Until Q-42 | API | P3 | Friend already referred by `ref1` | Try a second code for the same friend | Refused; only the first referral exists |
| PRM-TC-17 | Fully credit-paid subscription does not qualify | Until Q-08 | API | P3 | Referee has credit ≥ amount | Subscribe (due = 0) | Referral stays `PENDING` |
| PRM-TC-18 | Reward given once | PRM-SEC-04 | API | P2 | Referral `REWARDED` | Referee renews for next month | No second reward |
| PRM-TC-19 | Settings change behaviour | `prm.*` settings | Unit | P3 | Set `prm.trialKeys = ["PHONE"]` | Repeat PRM-TC-04 | Trial granted (device no longer a key) |

### 3.3 Security

| ID | Title | Traces | Type | Pri | Steps | Expected |
|---|---|---|---|---|---|---|
| PRM-TC-20 | Device key stored as a hash | PRM-SEC-02 | Unit | P2 | Read stored keys for `new1` | Device key is SHA-256; raw id not stored |
| PRM-TC-21 | Referral codes cannot be guessed | PRM-SEC-03 | Unit | P2 | Generate 1000 codes | All unique; each from a random source of ≥ 64 bits |
| PRM-TC-22 | App cannot trigger a reward | PRM-SEC-04 | API | P2 | Search for a route that grants a reward; call ops referral routes as SUBSCRIBER | None exists; 403 |
| PRM-TC-23 | Ops can see refused trials | PRM-SEC-01 (logging part) | API | P2 | `ops1`: `GET /ops/trial-refusals` after PRM-TC-04 | Row with time, user and matched key kind |

## 4. Coverage

| AC | Test cases |
|---|---|
| PRM-AC-01 | PRM-TC-01, PRM-TC-02 |
| PRM-AC-02 | PRM-TC-03 |
| PRM-AC-03 | PRM-TC-04 |
| PRM-AC-04 | PRM-TC-05 |
| PRM-AC-05 | PRM-TC-06 |

## 5. Not Tested

| Item | Why |
|---|---|
| PRM-SEC-01 rate limiting | Out of scope (DESIGN.md Section 8); refusal logging is tested (PRM-TC-23) |
| PRM-WF-02 what follows a trial (Q-06) | Default is no auto-convert; nothing to test beyond the trial meal ending normally |
