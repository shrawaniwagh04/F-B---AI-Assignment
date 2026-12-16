# Dabba — Module Breakdown

| Field | Value |
|---|---|
| Document | Module index |
| Parent | [`../requirement.md`](../requirement.md) (Draft v0.2) |
| Date | 2026-12-16 |
| Status | Draft. Module scope follows the requirement document; open questions (`Q-xx`) are carried over, not answered |

This file splits Dabba into modules. Each module has its own folder under `modules/`. Later documents for a module (`spec.md`, `design.md`, `plan.md`, tests) go in that folder.

**Rule:** a module adds no new requirements. Each one traces to an `FR`, `BR`, `NFR` or decision (`D-xx`) in `requirement.md`. Anything not decided stays an open question there.

---

## 1. Module List

| ID | Code | Module | Folder | Apps | Requirements |
|---|---|---|---|---|---|
| MOD-01 | IAM | Identity & Accounts | [`MOD-01-identity-accounts/`](MOD-01-identity-accounts/) | A1, A2, A3, A4 | Sections 2–3 (apps and roles) |
| MOD-02 | COOK | Cook Profile, Menu & Pricing | [`MOD-02-cook-profile-menu/`](MOD-02-cook-profile-menu/) | A2 | FR-20, FR-21, FR-23, BR-04 |
| MOD-03 | SUB | Discovery & Subscription | [`MOD-03-discovery-subscription/`](MOD-03-discovery-subscription/) | A1 | FR-01 – FR-05, BR-11 |
| MOD-04 | PRM | Free Trial & Referral | [`MOD-04-trial-referral/`](MOD-04-trial-referral/) | A1 | FR-06 – FR-08, BR-06 |
| MOD-05 | CHG | Subscription Changes & Cut-off | [`MOD-05-subscription-changes/`](MOD-05-subscription-changes/) | A1 | FR-10 – FR-15, BR-02, BR-09 |
| MOD-06 | ORD | Daily Orders & Capacity Allocation | [`MOD-06-daily-orders-capacity/`](MOD-06-daily-orders-capacity/) | System, A2 | FR-22, FR-61, FR-62, BR-03, BR-08 |
| MOD-07 | BKP | Cook Unavailability & Backup | [`MOD-07-cook-unavailability-backup/`](MOD-07-cook-unavailability-backup/) | A2, System | FR-25, FR-30 – FR-32, BR-01 |
| MOD-08 | DLV | Delivery & Rider (offline-first) | [`MOD-08-delivery-rider/`](MOD-08-delivery-rider/) | A3 | FR-40, FR-42, FR-43, NFR-01 |
| MOD-09 | BOX | Steel Box Tracking | [`MOD-09-steel-box-tracking/`](MOD-09-steel-box-tracking/) | A3, A4 | FR-41 |
| MOD-10 | CMP | Service Failures & Compensation | [`MOD-10-service-failures-compensation/`](MOD-10-service-failures-compensation/) | A1, A4 | FR-50 – FR-52, BR-07 |
| MOD-11 | RAT | Ratings | [`MOD-11-ratings/`](MOD-11-ratings/) | A1 | FR-60 |
| MOD-12 | OPS | Ops Alerts & Console | [`MOD-12-ops-alerts/`](MOD-12-ops-alerts/) | A4 | FR-70 |
| MOD-13 | FIN | Payments, Payouts & Reconciliation | [`MOD-13-payments-payouts-reconciliation/`](MOD-13-payments-payouts-reconciliation/) | A4 (Q-30) | FR-24, FR-80 – FR-82, BR-05, BR-10, NFR-02 |

Apps: A1 Customer, A2 Cook, A3 Rider, A4 Operations (see `requirement.md` Section 2).

---

## 2. Module Scope

### MOD-01 IAM: Identity & Accounts
- **Covers:** sign-up and login for the five roles: Subscriber, Cook, Rider, Operations, Finance. Each role sees only its own app.
- **Note:** no FR names login directly. The module exists because four apps and five roles are named (Sections 2–3). It also supplies the identity used to limit the free trial (MOD-04).
- **Open:** Q-07 (what identifies "one person"), Q-30 (finance access), Q-32 (platforms).

### MOD-02 COOK: Cook Profile, Menu & Pricing
- **Covers:** weekly menu (FR-20), declared capacity (FR-21), cook sets and changes own prices (FR-23, BR-04).
- **Open:** Q-14 (menu shape and deadline), Q-15 (capacity per day or week), **Q-16b** (when a price change applies), conflict C-4.

### MOD-03 SUB: Discovery & Subscription
- **Covers:** find nearby cooks (FR-01), view weekly menu (FR-04), monthly lunch-only plan paid in advance (FR-02, BR-11), group subscription (FR-03), dietary needs: allergies, Jain (FR-05).
- **Open:** Q-01, **Q-02**, Q-03, Q-04, Q-05, Q-34 (working days).

### MOD-04 PRM: Free Trial & Referral
- **Covers:** free trial for new customers (FR-06), once per person (FR-07, BR-06), referral reward (FR-08).
- **Open:** Q-06, Q-07, Q-08.

### MOD-05 CHG: Subscription Changes & Cut-off
- **Covers:** skip a day (FR-10), pause (FR-11), change address for a day (FR-12), 15-minute cut-off (FR-13, BR-09, D-02), late cancellation charged to the customer (FR-14, D-03), pay only for meals received (FR-15, BR-02).
- **Open:** **Q-11a** (15 minutes before what), Q-09, Q-10, Q-12a, Q-13.

### MOD-06 ORD: Daily Orders & Capacity Allocation
- **Covers:** builds each working day's lunch list per cook from active subscriptions minus skips and pauses. Never assigns a cook more than their declared capacity (FR-22, BR-03). Higher-rated cooks get more orders, but new cooks still get a chance (FR-61, FR-62, BR-08).
- **Open:** Q-15, Q-27.

### MOD-07 BKP: Cook Unavailability & Backup
- **Covers:** cook reports they cannot cook (FR-25). The system moves that cook's meals to other cooks automatically (FR-30), within their spare capacity (FR-31) and the subscriber's dietary needs (FR-32). If no cook has room, capacity wins over the lunch guarantee (BR-01, D-05).
- **Open:** Q-18, **Q-19a**, **Q-19b**, conflict C-3.

### MOD-08 DLV: Delivery & Rider
- **Covers:** pick up from several kitchens and deliver before lunch (FR-40), drop-off at reception where riders cannot go further (FR-42), mark deliveries offline with a clear "recorded / not yet synced" status (FR-43, NFR-01).
- **Open:** Q-20, Q-22, Q-23.

### MOD-09 BOX: Steel Box Tracking
- **Covers:** track reusable steel boxes out and back, so lost boxes are visible (FR-41).
- **Open:** Q-21.

### MOD-10 CMP: Service Failures & Compensation
- **Covers:** compensate the customer for late, wrong or missing food (FR-50, D-06). Record kitchen handover and delivery evidence to decide fault (FR-52). Charge the compensation to whoever caused the failure (FR-51, BR-07).
- **Open:** **Q-24**, **Q-25**.

### MOD-11 RAT: Ratings
- **Covers:** customers rate cooks (FR-60). The rating is used by MOD-06 for allocation.
- **Open:** Q-26.

### MOD-12 OPS: Ops Alerts & Console
- **Covers:** alert the ops team to problems before the customer calls, in place of WhatsApp groups (FR-70).
- **Open:** Q-28 (which events alert).

### MOD-13 FIN: Payments, Payouts & Reconciliation
- **Covers:** advance payments, refunds and credits, compensation, 10% commission per meal (FR-81, BR-10, D-04), weekly cook payouts (FR-24, BR-05), referral rewards, and month-end books that tally to the rupee (FR-80, FR-82, NFR-02).
- **Open:** Q-13, Q-16a, Q-17, Q-29, Q-30. The payment gateway was not discussed (Section 8).

---

## 3. Dependencies

```
MOD-01 IAM  ◄──── every module (login and role)

MOD-02 COOK ──► MOD-03 SUB ──► MOD-05 CHG ──► MOD-06 ORD ──► MOD-08 DLV ──► MOD-09 BOX
     │              │                             ▲    │           │
     │              ▼                             │    ▼           ▼
     │          MOD-04 PRM            MOD-11 RAT ─┘  MOD-07 BKP   MOD-10 CMP
     │                                                 │           │
     └──────────────► MOD-13 FIN ◄─── payments, credits, compensation, payouts
                                                       │           │
                   MOD-12 OPS ◄──── alerts from MOD-06, MOD-07, MOD-08, MOD-09, MOD-10, MOD-13
```

| Module | Depends on |
|---|---|
| MOD-02 COOK | MOD-01 |
| MOD-03 SUB | MOD-01, MOD-02 |
| MOD-04 PRM | MOD-01, MOD-03, MOD-13 |
| MOD-05 CHG | MOD-03 |
| MOD-06 ORD | MOD-02, MOD-03, MOD-05, MOD-11 |
| MOD-07 BKP | MOD-02, MOD-06 |
| MOD-08 DLV | MOD-06 |
| MOD-09 BOX | MOD-08 |
| MOD-10 CMP | MOD-08, MOD-13 |
| MOD-11 RAT | MOD-03 |
| MOD-12 OPS | MOD-06 – MOD-10, MOD-13 |
| MOD-13 FIN | MOD-02, MOD-03, MOD-05 |

---

## 4. Requirement Coverage

Every FR, BR and NFR in `requirement.md` belongs to at least one module.

| Requirement | Module |
|---|---|
| FR-01 – FR-05 | MOD-03 (FR-04 reads the menu from MOD-02) |
| FR-06 – FR-08 | MOD-04 |
| FR-10 – FR-15 | MOD-05 (FR-14, FR-15 billing effects in MOD-13) |
| FR-20, FR-21, FR-23 | MOD-02 |
| FR-22 | MOD-06 (also enforced in MOD-07) |
| FR-24 | MOD-13 |
| FR-25, FR-30 – FR-32 | MOD-07 |
| FR-40, FR-42, FR-43 | MOD-08 |
| FR-41 | MOD-09 |
| FR-50 – FR-52 | MOD-10 (money in MOD-13) |
| FR-60 | MOD-11 |
| FR-61, FR-62 | MOD-06 |
| FR-70 | MOD-12 |
| FR-80 – FR-82 | MOD-13 |
| BR-01 | MOD-07 |
| BR-02, BR-09 | MOD-05 |
| BR-03, BR-08 | MOD-06 |
| BR-04 | MOD-02 |
| BR-05, BR-10 | MOD-13 |
| BR-06 | MOD-04 |
| BR-07 | MOD-10 |
| BR-11 | MOD-03 |
| NFR-01 | MOD-08 |
| NFR-02 | MOD-13 |
| NFR-03 | MOD-05, MOD-07, MOD-08 |
| NFR-04 | All modules |

**Not yet a module:** notifications (push, SMS or WhatsApp), cook onboarding and food safety, rider pay and routing. These were not discussed in the call (`requirement.md` Section 8) and have no requirements yet.

---

## 5. Folder Layout

Each module folder holds:

| File | Purpose | Status |
|---|---|---|
| `spec.md` | Workflows, rules, data and acceptance criteria for the module, traced to `requirement.md` | Written (all 13) |
| `design.md` | Data model, APIs and screens (shared conventions in [`DESIGN.md`](DESIGN.md)) | Written (all 13), against requirement v0.3 |
| `plan.md` | Build tasks and order (shared core tasks, build slots and migration order in [`PLAN.md`](PLAN.md)) | Written (all 13) |
| `*.test.js` | Tests for the acceptance criteria | To do |

```
modules/
├── MODULES.md                       (this file)
├── MOD-01-identity-accounts/
├── MOD-02-cook-profile-menu/
├── ...
└── MOD-13-payments-payouts-reconciliation/
```

Suggested order for writing specs and building: MOD-01, MOD-02, MOD-03, MOD-05, MOD-06, MOD-13, MOD-07, MOD-08, MOD-09, MOD-10, MOD-04, MOD-11, MOD-12.

### 5.1 Spec Conventions

Every `spec.md` has the same sections: Purpose, Scope, Traced Requirements, Workflows, Data, Business Rules, Edge Cases, Acceptance Criteria, Open Questions, Dependencies.

| ID pattern | Meaning | Example |
|---|---|---|
| `<CODE>-WF-nn` | Workflow | `CHG-WF-01` |
| `<CODE>-RL-nn` | Module rule (traced to a BR, FR or D, or marked "derived") | `ORD-RL-01` |
| `<CODE>-EC-nn` | Edge case | `DLV-EC-02` |
| `<CODE>-AC-nn` | Acceptance criterion: the basis for tests | `FIN-AC-06` |
| `<CODE>-T-nn` | Build task in `plan.md` (`CORE-T-nn` for the shared foundation in `PLAN.md`) | `ORD-T-03` |

- **TBD Q-xx** marks anything not decided by the client.
- **"Until Q-xx is answered…"** marks a safe interim default chosen so the module can be built. Each one needs client confirmation.
- **"Derived"** marks a rule that follows directly from a stated requirement but is not word-for-word in the call.
- **Analyst Proposals** (last section of each spec) lists every item the analyst added that the call did not state. Each one must be confirmed or removed by the client. Nothing in that list is a client requirement.
- **Security** section in each spec applies the shared baseline in Section 6 to that module.

### 5.2 New Open Questions Raised by the Specs

These continue the numbering in `requirement.md` Section 10 and should be added there in v0.3.

| ID | P | Question | Module |
|---|---|---|---|
| Q-36 | P2 | Login method: phone + OTP, email + password, other? | MOD-01 |
| Q-37 | P2 | Who creates cook, rider, ops and finance accounts? Is there an admin role? | MOD-01 |
| Q-38 | P3 | Can one person hold more than one role? | MOD-01 |
| Q-39 | P2 | When a cook is full, refuse or offer a waitlist? | MOD-03 |
| Q-40 | P2 | Does a subscription renew automatically? | MOD-03 |
| Q-41 | P1 | Is a "month" a calendar month or 30 days? How is a mid-month start priced? | MOD-03 |
| Q-42 | P3 | How are self-referrals prevented? | MOD-04 |
| Q-43 | P3 | Can a skip, pause or address change be undone before the cut-off? | MOD-05 |
| Q-44 | P2 | When does the cook see the final daily list relative to their market trip? | MOD-06 |
| Q-45 | P2 | Is the subscriber asked before a backup cook is used; can they refuse? | MOD-07 |
| Q-46 | P2 | If a meal changes while the rider is offline, which version wins on sync? | MOD-08 |
| Q-47 | P2 | Do boxes belong to Dabba or to each cook? | MOD-09 |
| Q-48 | P2 | How does a rider bear compensation cost? | MOD-10 |
| Q-49 | P2 | How long after delivery can a customer report a problem? | MOD-10 |
| Q-50 | P3 | Who may rate a cook? | MOD-11 |
| Q-51 | P2 | Rounding rule for commission and split amounts? | MOD-13 |
| Q-52 | **P1** | Which data-protection laws apply (for example, India's Digital Personal Data Protection Act, 2023)? How is consent taken for dietary data, which can reveal health (allergies) and religion (Jain)? Needs legal input. | MOD-03, all |
| Q-53 | P2 | How long is each kind of data kept: personal data after an account closes, delivery photos, locations, financial records? | MOD-01, MOD-08, MOD-13 |
| Q-54 | P3 | Can people browse cooks without logging in? | MOD-01, MOD-03 |
| Q-55 | P2 | Which ops or finance actions need a second person's approval (refunds, manual credits, large compensation, payouts, bank-detail changes)? | MOD-10, MOD-13 |
| Q-56 | P2 | Are cooks' and riders' identities and bank accounts verified before payouts? (Onboarding was not discussed, Section 8.) | MOD-13 |
| Q-57 | P2 | What personal details may each role see: subscriber phone and address for riders and cooks; the cook's home address for subscribers? Masked calling? | MOD-02, MOD-06, MOD-08 |
| Q-58 | P2 | Should ops and finance accounts use two-factor login? | MOD-01 |
| Q-59 | P2 | Lost or stolen rider phone: remote logout, and what happens to its unsynced deliveries? | MOD-01, MOD-08 |
| Q-60 | P3 | Can a cook see who gave each rating? | MOD-11 |
| Q-61 | P3 | If a cook withdraws a day-off report, do their meals come back from the backup cook? | MOD-07 |

---

## 6. Security Baseline

**Security was not discussed in the call** (`requirement.md` Section 7). The controls below are standard practice for an app that holds personal data, home addresses, dietary data and money. They are **proposed by the analyst, not client requirements**, and need client sign-off. Anything that needs a client or legal decision is an open question (Q-52 to Q-59), not an assumption.

| ID | Control | Why it matters for Dabba |
|---|---|---|
| SEC-B01 | **Authenticate every request**, except sign-up and login. | Four apps, five roles (Section 2–3) |
| SEC-B02 | **Authorise on the server**: check role *and* ownership on every request (a subscriber sees only their own meals, a cook only their own orders, a rider only their own run). | Stops one user reading or changing another's data |
| SEC-B03 | **Show each role only the data it needs.** Exact exposure rules are Q-57. | Home kitchens, home and office addresses, phone numbers |
| SEC-B04 | **Protect sensitive data**: encrypt personal and bank data in storage; treat dietary data as sensitive (Q-52). | Allergies (health), Jain (religion), bank details |
| SEC-B05 | **Store secrets safely**: passwords as slow salted hashes; OTPs short-lived and single-use; no keys or secrets in code or apps. | Login method is Q-36 |
| SEC-B06 | **Manage sessions**: expiry, logout, remote end of sessions (lost phone, deactivation). | Rider phones carry customer data (Q-59) |
| SEC-B07 | **Audit log**: record who did what and when for sensitive actions (price and capacity changes, manual assignment, fault decisions, compensation, refunds, payouts, account changes). Logs cannot be edited. | Disputes (FR-52), books to the rupee (FR-80) |
| SEC-B08 | **Rate-limit** login, OTP, trial and referral requests. | Trial abuse in the pilot (FR-07) |
| SEC-B09 | **Validate input and encode output**: menu text, comments, photos (type and size), codes. | Text from one user is shown in other apps |
| SEC-B10 | **Never trust the app for money or time**: amounts calculated on the server; payment success only from the gateway's signed confirmation; cut-off uses server time; card and UPI data never stored. | Advance payments, cut-off (FR-13), PCI DSS scope |
| SEC-B11 | **Idempotency**: every payment, refund and rider action carries a unique id, so a retry never doubles it. | Offline rider sync (FR-43), payments |
| SEC-B12 | **Encrypt all traffic** (HTTPS) between apps and server. | All apps |

Each module's `spec.md` maps these to concrete controls (`<CODE>-SEC-nn`).
