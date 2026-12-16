# MOD-04 PRM — Free Trial & Referral: Build Plan

| Field | Value |
|---|---|
| Module | MOD-04 · Code `PRM` |
| Spec | [`spec.md`](spec.md) |
| Design | [`design.md`](design.md) |
| Shared plan | [`../PLAN.md`](../PLAN.md) |
| Baseline | `requirement.md` v0.3 |
| Status | Draft |

## 1. Goal

One free trial lunch per person, checked against phone and device identity keys recorded at grant time, and counted against the cook's capacity like any meal. Referral codes: a ₹100 credit to the referrer when the friend's first paid subscription activates, granted only by a server-side listener and posted to the ledger.

No v0.3 decision settles Q-06, Q-07 or Q-08; defaults are used. D-16 (Mon–Fri) limits trial dates.

**Split build:** PRM-T-01 (the migration) is pulled forward into the SUB slot, because `meal.trial_id` references `trial`. The rest is built in this module's normal slot (after CMP).

## 2. Prerequisites

| Needs | Why |
|---|---|
| MOD-01 IAM | `identity_key` rows (`PHONE`, `DEVICE`), sign-up hook for `referralCode` |
| MOD-03 SUB | `subscription.activated` with `due_paise`, saved addresses, radius |
| MOD-06 ORD | `ord.assignMeal` with capacity check |
| MOD-13 FIN | `fin.postReferralReward` (FIN-T-09); `TRIAL_COST` settlement (FIN-T-06) |
| CORE-T-11 | Notification feed for "Liked your lunch?" |

## 3. Build Order

1. Schema (early) → 2. Eligibility → 3. Start trial → 4. Trial end and conversion → 5. Referral code and sign-up hook → 6. Reward listener → 7. Screens.

## 4. Tasks

| ID | Task | Files | Traces | Depends on |
|---|---|---|---|---|
| PRM-T-01 | Migration `004_prm.sql`: `trial`, `trial_identity`, `trial_refusal`, `referral_code`, `referral` (built in the SUB slot) | `server/migrations/004_prm.sql` | design 4 | SUB-T-01 |
| PRM-T-02 | Settings `prm.trialMeals = 1`, `prm.trialMaxDaysAhead = 14`, `prm.trialKeys = ["PHONE","DEVICE"]`, `prm.referralRewardPaise = 10000`, `prm.referralRewardTo = REFERRER` | `server/seed/settings.js` | Q-06, Q-07, Q-08 defaults | CORE-T-04 |
| PRM-T-03 | `eligibility(userId)`: `ALREADY_CUSTOMER`, `TRIAL_USED`, `TRIAL_USED_BY_SAME_PERSON` (any key hash in `trial_identity`), writing `trial_refusal`; `GET /trial/eligibility` | `modules/prm/trial.js` | PRM-RL-01, PRM-EC-01, -02, -03, PRM-SEC-01, -02 | PRM-T-01, IAM-T-09 |
| PRM-T-04 | `POST /trials { cookId, date, addressId }` in one `BEGIN IMMEDIATE`: re-check eligibility, working day before cut-off within 14 days, address in radius, insert `trial` and copy identity keys **at grant**, `ord.assignMeal` with the cook's current price split; capacity refusal rolls back → 409 | `trial.js` | PRM-WF-01, PRM-RL-02, PRM-EC-05 | PRM-T-03, ORD-T-04 |
| PRM-T-05 | Job `trialEnd` (19:00): ended trials → `ENDED` + notification linking to subscribe; `subscription.activated` listener marks `CONVERTED` within 30 days | `modules/prm/jobs.js` | PRM-WF-02 | PRM-T-04, CORE-T-07 |
| PRM-T-06 | `GET /me/referral`: create a 10-char random base32 code on first call; link and the user's referrals with status and reward | `modules/prm/referral.js` | PRM-WF-03, PRM-SEC-03 | PRM-T-01 |
| PRM-T-07 | Sign-up hook: `POST /auth/signup` accepts optional `referralCode`; `recordReferral` → unknown code ignored, shared key or same user → `REJECTED SELF_REFERRAL`, else `PENDING` | `referral.js`, IAM `service.js` | PRM-WF-03, PRM-EC-04, Q-42 default | PRM-T-06, IAM-T-09 |
| PRM-T-08 | `subscription.activated` listener: referee's `PENDING` referral and purchase `due_paise > 0` → `QUALIFIED`, `fin.postReferralReward` in the same transaction → `REWARDED` with ledger ids; no API can trigger it | `referral.js` | PRM-RL-03, PRM-SEC-04, FR-08 | PRM-T-07, FIN-T-09 |
| PRM-T-09 | Ops reads: `GET /ops/trials`, `GET /ops/trial-refusals`, `GET /ops/referrals` (OPS, FINANCE) | `modules/prm/routes.js` | PRM-SEC-01 | PRM-T-03 |
| PRM-T-10 | Customer screens PRM-S01 (banner only if eligible), S02 (start trial), S03 (refused text), S04 (refer a friend); ops PRM-S05 | `web/src/customer/trial/`, `web/src/ops/promotions/` | design 8 | PRM-T-04, T-06, T-09 |
| PRM-T-11 | Tests in `prm.test.js` (Section 5) | `modules/prm/prm.test.js` | PRM-AC-01 – 05 | all above |

## 5. Tests

| AC | Test | Task |
|---|---|---|
| PRM-AC-01 | New subscriber eligible; `POST /trials` creates trial + 1 meal | PRM-T-04 |
| PRM-AC-02 | Same account again → 422 `TRIAL_USED` | PRM-T-03 |
| PRM-AC-03 | New account, same device → 422 `TRIAL_USED_BY_SAME_PERSON`; refusal row written | PRM-T-03 |
| PRM-AC-04 | Trial meal is on the cook's list for that date and counts as committed | PRM-T-04 |
| PRM-AC-05 | Referee signs up with code, buys a paid subscription → `REWARDED`, `REFERRAL_REWARD` 10000 paise to the referrer | PRM-T-08 |
| extra | Two parallel trial requests from new accounts on the same device → exactly one trial | PRM-T-04 |
| extra | Referee sharing a device with the referrer → `REJECTED` | PRM-T-07 |
| extra | Fully credit-paid subscription (`due = 0`) → referral stays `PENDING` | PRM-T-08 |

## 6. Settings

| Key | Default |
|---|---|
| `prm.trialMeals` | 1 |
| `prm.trialMaxDaysAhead` | 14 |
| `prm.trialKeys` | `["PHONE","DEVICE"]` |
| `prm.referralRewardPaise` | 10000 |
| `prm.referralRewardTo` | `REFERRER` |

## 7. Open Items Affecting the Build

| Q | Built as |
|---|---|
| Q-06 | 1 free lunch, no payment details; Dabba pays the cook |
| Q-07 | Phone or device match refuses; address is not a key |
| Q-08 | ₹100 to the referrer on the friend's first paid subscription |
| Q-42 | Shared identity key → self-referral, rejected |
| SEC-B08 | Rate limiting is out of this design; refusals are visible to ops instead |

## 8. Done When

- All PRM-AC tests pass, including the parallel same-device test.
- Rewards are posted only by the server listener and appear in the ledger.
