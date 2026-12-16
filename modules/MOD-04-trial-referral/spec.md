# MOD-04 PRM — Free Trial & Referral: Specification

| Field | Value |
|---|---|
| Module | MOD-04 · Code `PRM` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer |
| Status | Draft |

## 1. Purpose

Give new customers a free trial, and stop the same person taking it again (a pilot user took it 4 times). Reward subscribers who bring a friend.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Free-trial eligibility and start | Paid subscription (MOD-03) |
| One trial per person | Money ledger for rewards (MOD-13) |
| Referral code, tracking and reward | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-06 | New customers get a free trial `[03:21]` |
| FR-07, BR-06 | Free trial limited to once per person; a pilot user took it 4 times `[03:33]`, `[03:36]` |
| FR-08 | Referral: a subscriber who brings a friend gets a reward; reward not decided `[03:21]` |
| FR-82 | Referral rewards are a money flow finance must track |

## 4. Workflows

### PRM-WF-01 Start a free trial
1. A signed-in subscriber picks a cook and asks for a trial.
2. The system checks eligibility (PRM-RL-01). If the person has had a trial before, the request is refused with a clear message.
3. The trial length (days or meals) and whether payment details are needed upfront are **TBD Q-06**.
4. The trial uses the same daily meal flow as a paid subscription (MOD-06), so it counts against the cook's capacity (BR-03).
5. The system records a `TrialRecord` against the person's identity keys, at the moment the trial is granted (not when it ends).

### PRM-WF-02 Trial ends
1. On the last trial day the trial ends.
2. What follows (offer to subscribe, or auto-convert if payment details were taken) is **TBD Q-06**.

### PRM-WF-03 Referral
1. Each subscriber has a referral code or link.
2. A friend signs up using it. The system records a `Referral` with status `PENDING`.
3. When the qualifying event happens (**signup or first paid month: Q-08**), the reward is granted.
4. The reward (credit, free meals), who gets it (referrer, friend, or both) are **TBD Q-08**. The reward is posted in MOD-13.
5. Guarding against self-referral is **Q-42**.

## 5. Data

### TrialRecord
| Field | Notes |
|---|---|
| trialId | |
| userId | |
| identityKeys[] | Phone, payment method, address, device: which ones is **Q-07** |
| cookId, startDate, endDate | |
| status | `ACTIVE` \| `ENDED` \| `CONVERTED` |

### Referral
| Field | Notes |
|---|---|
| referralId | |
| referrerId, refereeId | |
| status | `PENDING` \| `QUALIFIED` \| `REWARDED` \| `REJECTED` |
| reward | **Q-08** |

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| PRM-RL-01 | A person gets at most one free trial. Which identity keys are checked, and whether one matching key is enough to refuse, is **Q-07**. | FR-07, BR-06 |
| PRM-RL-02 | A trial counts against the cook's capacity like any meal. | BR-03 |
| PRM-RL-03 | Every referral reward is recorded as a money movement in MOD-13. | FR-82 |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| PRM-EC-01 | Same person, new phone number, same payment method or address | Refused if that key is one of the Q-07 keys |
| PRM-EC-02 | Flatmates at the same address each want a trial | Depends on whether address is a key (**Q-07**); address alone may block genuine people |
| PRM-EC-03 | Trial user is already a paying subscriber | Refused; trial is for new customers (FR-06) |
| PRM-EC-04 | Subscriber refers themselves with a second account | **Q-42** |
| PRM-EC-05 | Chosen cook has no capacity for the trial | Refused, same as a subscription (SUB-RL-02) |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| PRM-AC-01 | A new customer can start a free trial. |
| PRM-AC-02 | A second trial by the same account is refused. |
| PRM-AC-03 | A second trial by a new account sharing an identity key (per Q-07) is refused. |
| PRM-AC-04 | A trial meal appears in the cook's daily list and uses capacity. |
| PRM-AC-05 | A referral is tracked from code use to reward, and the reward appears in the finance ledger. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-06 | Trial length; payment details upfront? |
| Q-07 | Identity keys for "one per person" |
| Q-08 | Referral reward: what, to whom, when |
| **Q-42** (new) | How are self-referrals and referral abuse prevented (same identity keys as the trial?) |

## 10. Dependencies

Depends on MOD-01 (identity), MOD-03 (subscription flow), MOD-06 (daily meals), MOD-13 (rewards).

## 11. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6. This module exists partly because of abuse (one pilot user took 4 trials), so abuse controls matter here.

| ID | Control | Ref |
|---|---|---|
| PRM-SEC-01 | Trial and referral requests are rate-limited per account, device and network. Refused attempts are logged so ops can see abuse patterns. | SEC-B08, FR-07 |
| PRM-SEC-02 | Identity keys kept only for matching (for example, device id) are stored as one-way hashes. | SEC-B04 |
| PRM-SEC-03 | Referral codes are long and random enough that they cannot be guessed. | SEC-B09 |
| PRM-SEC-04 | Only the server grants a reward, and only on the qualifying event (Q-08). The app cannot trigger it. | SEC-B10 |

## 12. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| PRM-WF-01 step 5 | Record the trial when it is granted, not when it ends, so a second trial cannot start in parallel |
| PRM-WF-03 step 1 | Each subscriber has a referral code or link (the mechanism was not discussed) |
