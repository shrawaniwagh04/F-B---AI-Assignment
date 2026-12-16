# MOD-04 PRM — Free Trial & Referral: Task List

| Field | Value |
|---|---|
| Module | MOD-04 · Code `PRM` |
| Plan | [`plan.md`](plan.md) (files, traces and full task wording) |
| Spec / Design | [`spec.md`](spec.md) · [`design.md`](design.md) |
| Build slot | 11 (see [`../PLAN.md`](../PLAN.md) Section 2) |
| Size | 11 build tasks · 8 acceptance tests |
| Status | Not started |

Tick a box when the task is merged and its tests pass. This list adds no requirements; each item is a task from `plan.md` with the same ID. Generated from `plan.md`: if the plan changes, update this list to match.

## 1. Build Order

1. Schema (early) → 2. Eligibility → 3. Start trial → 4. Trial end and conversion → 5. Referral code and sign-up hook → 6. Reward listener → 7. Screens.

**Built in another slot:** PRM-T-01 (slot 3, with SUB).

## 2. Tasks

- [x] **PRM-T-01** *(build in slot 3 with SUB)* Migration `004_prm.sql`: `trial`, `trial_identity`, `trial_refusal`, `referral_code`, `referral` (built in the SUB slot) — needs SUB-T-01
- [ ] **PRM-T-02** Settings `prm.trialMeals = 1`, `prm.trialMaxDaysAhead = 14`, `prm.trialKeys = ["PHONE","DEVICE"]`, `prm.referralRewardPaise = 10000`, `prm.referralRewardTo = REFERRER` — needs CORE-T-04
- [ ] **PRM-T-03** `eligibility(userId)`: `ALREADY_CUSTOMER`, `TRIAL_USED`, `TRIAL_USED_BY_SAME_PERSON` (any key hash in `trial_identity`), writing `trial_refusal`; `GET /trial/eligibility` — needs PRM-T-01, IAM-T-09
- [ ] **PRM-T-04** `POST /trials { cookId, date, addressId }` in one `BEGIN IMMEDIATE`: re-check eligibility, working day before cut-off within 14 days, address in radius, insert `trial` and copy identity keys **at grant**, `ord.assignMeal` with the cook's current price split; capacity refusal rolls back → 409 — needs PRM-T-03, ORD-T-04
- [ ] **PRM-T-05** Job `trialEnd` (19:00): ended trials → `ENDED` + notification linking to subscribe; `subscription.activated` listener marks `CONVERTED` within 30 days — needs PRM-T-04, CORE-T-07
- [ ] **PRM-T-06** `GET /me/referral`: create a 10-char random base32 code on first call; link and the user's referrals with status and reward — needs PRM-T-01
- [ ] **PRM-T-07** Sign-up hook: `POST /auth/signup` accepts optional `referralCode`; `recordReferral` → unknown code ignored, shared key or same user → `REJECTED SELF_REFERRAL`, else `PENDING` — needs PRM-T-06, IAM-T-09
- [ ] **PRM-T-08** `subscription.activated` listener: referee's `PENDING` referral and purchase `due_paise > 0` → `QUALIFIED`, `fin.postReferralReward` in the same transaction → `REWARDED` with ledger ids; no API can trigger it — needs PRM-T-07, FIN-T-09
- [ ] **PRM-T-09** Ops reads: `GET /ops/trials`, `GET /ops/trial-refusals`, `GET /ops/referrals` (OPS, FINANCE) — needs PRM-T-03
- [ ] **PRM-T-10** Customer screens PRM-S01 (banner only if eligible), S02 (start trial), S03 (refused text), S04 (refer a friend); ops PRM-S05 — needs PRM-T-04, T-06, T-09
- [ ] **PRM-T-11** Tests in `prm.test.js` (Section 5) — needs all above

## 3. Acceptance Tests

One test per row, in `server/src/modules/prm/prm.test.js` unless the task says otherwise.

- [ ] **PRM-AC-01** New subscriber eligible; `POST /trials` creates trial + 1 meal (PRM-T-04)
- [ ] **PRM-AC-02** Same account again → 422 `TRIAL_USED` (PRM-T-03)
- [ ] **PRM-AC-03** New account, same device → 422 `TRIAL_USED_BY_SAME_PERSON`; refusal row written (PRM-T-03)
- [ ] **PRM-AC-04** Trial meal is on the cook's list for that date and counts as committed (PRM-T-04)
- [ ] **PRM-AC-05** Referee signs up with code, buys a paid subscription → `REWARDED`, `REFERRAL_REWARD` 10000 paise to the referrer (PRM-T-08)
- [ ] **Extra** Two parallel trial requests from new accounts on the same device → exactly one trial (PRM-T-04)
- [ ] **Extra** Referee sharing a device with the referrer → `REJECTED` (PRM-T-07)
- [ ] **Extra** Fully credit-paid subscription (`due = 0`) → referral stays `PENDING` (PRM-T-08)

## 4. Done When

- [ ] All PRM-AC tests pass, including the parallel same-device test.
- [ ] Rewards are posted only by the server listener and appear in the ledger.
