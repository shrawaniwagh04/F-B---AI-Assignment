# MOD-11 RAT — Ratings: Specification

| Field | Value |
|---|---|
| Module | MOD-11 · Code `RAT` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer (give, view); A2 Cook (view own); A4 Operations (view) |
| Status | Draft |

## 1. Purpose

Let customers rate cooks, and supply each cook's rating to allocation (MOD-06), where higher-rated cooks get more orders.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Giving a rating | How ratings affect allocation (MOD-06, FR-61, FR-62) |
| Cook's average rating | Rider ratings (**Q-26**) |
| Showing ratings in search and to the cook | |

## 3. Traced Requirements

| Ref | Requirement |
|---|---|
| FR-60 | Customers can rate cooks `[03:53]` |
| FR-61 | Higher-rated cooks get more orders (uses this module's output) |
| FR-62, BR-08 | New cooks must still get a chance (cooks with few or no ratings) |

## 4. Workflows

### RAT-WF-01 Rate a cook
1. After a lunch is delivered, the subscriber can rate the cook who made it (the current `cookId` on the meal, which may be a backup cook).
2. The scale, and whether rating is per meal or per week, are **TBD Q-26**.
3. An optional comment can be added.
4. Who may rate (only people who received meals from that cook; each group member or only the payer) is **Q-50**.

### RAT-WF-02 Calculate the cook's rating
1. The system keeps each cook's average rating and the number of ratings.
2. A cook with no ratings shows "New" instead of a number, so they are not shown as badly rated (supports FR-62).
3. MOD-06 reads the average and count for ranking.

### RAT-WF-03 View ratings
- Customer app: average and count on each cook in search and on the cook's page.
- Cook app: the cook sees their own average and comments.
- Ops app: all ratings, to spot problems.

## 5. Data

### Rating
| Field | Notes |
|---|---|
| ratingId | |
| cookId | Cook who made the meal |
| subscriberId | |
| mealId or week | Per meal or per week (**Q-26**) |
| score | Scale **Q-26** |
| comment | Optional |
| createdAt | |

### CookRatingSummary
| Field | Notes |
|---|---|
| cookId | |
| average, count | Read by MOD-06 |

## 6. Business Rules

| ID | Rule | Ref |
|---|---|---|
| RAT-RL-01 | A rating is for the cook who actually made that meal. | FR-60 |
| RAT-RL-02 | A subscriber gives at most one rating per meal (or per week, Q-26), and may change it. | Derived |
| RAT-RL-03 | A cook with no ratings is shown as "New", not as zero. | FR-62 |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| RAT-EC-01 | Lunch made by a backup cook | Rating goes to the backup cook |
| RAT-EC-02 | Subscriber rates a meal that was `FAILED` | Not allowed; they report an incident instead (MOD-10) |
| RAT-EC-03 | Subscriber edits a rating | Latest value counts; summary recalculated |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| RAT-AC-01 | A subscriber can rate the cook after a delivered lunch. |
| RAT-AC-02 | A rating for a backup-cooked meal counts for the backup cook. |
| RAT-AC-03 | A cook's average and count update after each rating. |
| RAT-AC-04 | A cook with no ratings shows "New" in search. |
| RAT-AC-05 | A rating cannot be given for a meal that was not delivered. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-26 | Scale; per meal or per week; rider ratings |
| Q-27 | How rating and new-cook boost combine (MOD-06) |
| **Q-50** (new) | Who may rate: only subscribers who received meals from the cook? Each group member, or only the payer? |

## 10. Dependencies

Depends on MOD-03 (subscribers), MOD-06 (delivered meals). Used by MOD-03 (display), MOD-06 (ranking).

## 11. Security

Applies the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6. Ratings affect cooks' income through allocation (FR-61), so fake ratings are a risk.

| ID | Control | Ref |
|---|---|---|
| RAT-SEC-01 | Only a subscriber who received a delivered meal from the cook can rate it (exact rule **Q-50**), so ratings cannot be stuffed. | SEC-B02, Q-50 |
| RAT-SEC-02 | Comments are checked and encoded before display. | SEC-B09 |
| RAT-SEC-03 | Whether the cook can see who gave each rating is **Q-60**. | Q-60 |

## 12. Analyst Proposals (need confirmation)

| Item | Proposal |
|---|---|
| RAT-WF-01 step 3 | Optional comment with a rating |
| RAT-RL-02 | One rating per meal (or week); can be edited |
| RAT-RL-03 | Show "New" for cooks with no ratings |
| RAT-EC-02 | No rating for a failed meal |
