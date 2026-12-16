# MOD-01 IAM — Identity & Accounts: Specification

| Field | Value |
|---|---|
| Module | MOD-01 · Code `IAM` |
| Parent | [`../MODULES.md`](../MODULES.md), [`../../requirement.md`](../../requirement.md) v0.2 |
| Apps | A1 Customer, A2 Cook, A3 Rider, A4 Operations |
| Status | Draft |

## 1. Purpose

Give every person who uses Dabba an account with one role, and let each role into its own app only. This module also supplies the identity that MOD-04 uses to allow one free trial per person.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Accounts for the five roles in `requirement.md` Section 3 | Cook onboarding, verification, hygiene checks (Section 8: not discussed) |
| Login and logout | Rider employment model (Section 8) |
| Role-based access to the four apps | Security design (NFRs not discussed, Section 7) |
| Deactivating an account | |

## 3. Traced Requirements

| Ref | What it means for this module |
|---|---|
| Section 2 | Four apps: Customer (A1), Cook (A2), Rider (A3), Operations (A4) |
| Section 3 | Five roles: Subscriber, Cook, Rider, Operations, Finance |
| FR-07 | The trial limit needs a stable way to identify "one person" (Q-07) |
| Q-30 | Finance may use the Ops app or a separate view |
| Q-32 | Platforms for each app are not decided |

## 4. Roles and App Access

| Role | App | Notes |
|---|---|---|
| Subscriber | A1 Customer | Can be a member of a group subscription (MOD-03) |
| Cook | A2 Cook | |
| Rider | A3 Rider | |
| Operations | A4 Operations | 3 people at launch (Section 6) |
| Finance | A4 Operations, finance views (**TBD Q-30**) | |

**IAM-RL-01:** A user can open only the app(s) their role allows. Whether one person may hold more than one role (for example, a cook who also subscribes) is **Q-38**.

## 5. Workflows

### IAM-WF-01 Subscriber sign-up
1. A person opens the Customer app and signs up.
2. The system captures the identifier used to log in (**TBD Q-36**) and the details needed to check trial eligibility (**TBD Q-07**).
3. The system creates a `User` with role `SUBSCRIBER` and status `ACTIVE`.
4. If the identifier already belongs to an account, sign-up is refused and the person is pointed to login.

### IAM-WF-02 Create cook, rider, ops and finance accounts
1. An authorised user creates the account (**who can do this: Q-37**).
2. The system creates the `User` with the given role and status `ACTIVE`.
3. A cook account is linked to a cook profile in MOD-02.

### IAM-WF-03 Login
1. The user enters their login identifier and credential (**method TBD Q-36**).
2. If valid and the account is `ACTIVE`, the user is signed in to the app for their role.
3. If the role does not match the app, access is refused.

### IAM-WF-04 Logout
The user's session ends on that device. On the Rider app, deliveries saved offline but not yet synced must not be lost on logout (see MOD-08, DLV-RL-03). The app warns the rider before logout if anything is unsynced.

### IAM-WF-05 Deactivate account
1. An authorised user deactivates the account (**who: Q-37**).
2. The user can no longer log in.
3. Records the user created (subscriptions, meals, deliveries, money) are kept, because finance must reconcile them (FR-80).

## 6. Data

### User
| Field | Notes |
|---|---|
| userId | System-generated |
| role | `SUBSCRIBER` \| `COOK` \| `RIDER` \| `OPS` \| `FINANCE` |
| name | |
| loginIdentifier | Phone or email (**Q-36**); unique |
| trialIdentityKey | Value(s) used to enforce one trial per person (**Q-07**) |
| status | `ACTIVE` \| `DEACTIVATED` |
| createdAt | |

## 7. Edge Cases

| ID | Case | Handling |
|---|---|---|
| IAM-EC-01 | Same person signs up again with a new phone or email to get another trial | Covered by MOD-04 using `trialIdentityKey` (Q-07) |
| IAM-EC-02 | Rider logs out with unsynced deliveries | Warn and keep the offline queue (IAM-WF-04) |
| IAM-EC-03 | A deactivated cook still has active subscribers | Treated as cook unavailability; MOD-07 moves meals (**Q-37** for who decides) |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| IAM-AC-01 | A new subscriber can sign up and log in to the Customer app. |
| IAM-AC-02 | Sign-up with an identifier that already exists is refused. |
| IAM-AC-03 | A user with role `COOK` cannot open the Rider, Customer or Ops app, and so on for each role. |
| IAM-AC-04 | A deactivated user cannot log in, and their past records are still visible to ops and finance. |
| IAM-AC-05 | A rider logging out with unsynced deliveries is warned, and the deliveries are not lost. |

## 9. Open Questions

| ID | Question |
|---|---|
| Q-07 | What identifies "one person" for the trial? |
| Q-30 | Does finance use the Ops app or a separate view? |
| Q-32 | Which platform for each app? |
| **Q-36** (new) | Login method: phone + OTP, email + password, or something else? |
| **Q-37** (new) | Who creates cook, rider, ops and finance accounts? Is there an admin role? |
| **Q-38** (new) | Can one person hold more than one role (for example, a cook who is also a subscriber)? |

## 10. Dependencies

Used by every other module for login and role checks. Depends on no other module.

## 11. Security

Security was not discussed in the call (`requirement.md` Section 7). The controls below apply the shared baseline in [`../MODULES.md`](../MODULES.md) Section 6 (`SEC-B`). Items that need a client decision are open questions.

| ID | Control | Ref |
|---|---|---|
| IAM-SEC-01 | Every request is authenticated, except sign-up and login (and cook browsing if Q-54 allows it). | SEC-B01, Q-54 |
| IAM-SEC-02 | The server checks the role on every request. Hiding screens in an app is not enough. | SEC-B02 |
| IAM-SEC-03 | Login and OTP requests are rate-limited; repeated failures lock the account for a while. | SEC-B08 |
| IAM-SEC-04 | Passwords (if used) are stored only as a slow salted hash; OTPs (if used) are short-lived and single-use. | SEC-B05, Q-36 |
| IAM-SEC-05 | Sessions expire. Deactivating an account ends all its sessions at once. | SEC-B06 |
| IAM-SEC-06 | Whether ops and finance accounts need two-factor login is **Q-58**. | Q-58 |
| IAM-SEC-07 | If a rider's phone is lost, ops can end that rider's sessions remotely (**Q-59**). | Q-59 |
| IAM-SEC-08 | Identity keys for the trial check: a payment method is kept only as the gateway's token or fingerprint, never the card or UPI details. | SEC-B10 |
| IAM-SEC-09 | Creating accounts, changing roles and deactivating accounts are written to the audit log. | SEC-B07 |

## 12. Analyst Proposals (need confirmation)

Not stated in the call. Added so the module is complete; confirm or remove.

| Item | Proposal |
|---|---|
| IAM-WF-04 | Warn the rider before logout if deliveries are unsynced (follows from FR-43) |
| IAM-WF-05 step 3 | Keep a deactivated user's records for finance (follows from FR-80; retention period is Q-53) |
