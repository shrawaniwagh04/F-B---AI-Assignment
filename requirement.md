# Dabba — Requirement Specification (Draft v0.3)

| Field | Value |
|---|---|
| Document type | Business & Functional Requirement Specification |
| Source | One discovery call (auto-generated transcript, ~5 min, ended early) |
| Participants | Aniruddha (founder / product), Rahul (operations), Mitul (delivery), Shatakshi (finance), Vandith (interviewer) |
| Status | **Draft: has open questions.** The call ended before pricing, timelines and several rules were covered. v0.2 and v0.3 add the client's answers (see [Section 13](#13-decisions-log)). |
| Date | 2026-12-16 |

> **How to read this document**
> - Every requirement is traced to the transcript timestamp it came from, for example `[02:04]`.
> - Anything the transcript does **not** say is **not** written as a requirement. It is listed in [Section 10: Open Questions](#10-open-questions) with an ID (`Q-xx`), and the related requirement points to it.
> - The transcript was auto-generated and contains speech-to-text errors. The interpretations used are listed in [Section 11](#11-transcript-interpretation-notes) and should be confirmed.

---

## 1. Product Overview

**Dabba** is a marketplace that connects **home cooks** (for example, homemakers and retired people who cook well but have no proper way to sell) with **subscribers** (office workers, students) who want home-cooked food every day without having to think about it `[00:15]`.

Subscribers find a nearby cook and pay for a **monthly subscription in advance** `[00:44]`. Riders collect meals from several kitchens and deliver them before lunch in reusable steel boxes `[02:44]`. Dabba earns a commission on every meal `[03:21]`.

**Core promise (on the poster):** a subscriber is guaranteed lunch on every working day `[02:04]`. **Lunch is the only meal offered** (D-07). Working days are **Monday to Friday** (D-16), and lunch is delivered **by 12:30 PM** (D-18).

**Guiding principle:** the customer pays only for what they actually receive `[01:19]`.

---

## 2. Applications in Scope

Four applications were named `[04:37]`. **All four are in the first release** (D-22):

| # | Application | Primary user |
|---|---|---|
| A1 | Customer app | Subscribers |
| A2 | Cook app | Home cooks |
| A3 | Rider app | Delivery riders |
| A4 | Operations app | Rahul's ops team (3 people) `[04:08]` |

> Finance (Shatakshi) needs month-end reconciliation `[04:17]`, but no separate finance app was named. Whether finance works inside the Operations app or needs its own is **Q-30**.

---

## 3. User Roles

| Role | Description | Source |
|---|---|---|
| Subscriber | Individual, or a group (flatmates or family) sharing one subscription | `[00:44]`, `[01:29]` |
| Cook | Home cook who publishes a weekly menu and daily capacity, sets own prices, is paid weekly | `[01:51]`, `[02:27]` |
| Rider | Picks up from multiple kitchens and delivers before lunch; returns steel boxes | `[02:44]` |
| Operations team | Runs the business day to day; wants to see problems before customers call | `[04:08]` |
| Finance | Reconciles all money at month end, to the rupee | `[04:17]` |

---

## 4. Functional Requirements

### 4.1 Discovery & Subscription (Customer app)

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-01 | Subscriber can find cooks **near** their location. | `[00:44]` | Q-01 |
| FR-02 | Subscriber can subscribe to a cook on a **monthly** plan, **paid in advance**. The plan covers **lunch only**, one per working day (Mon–Fri). Monthly amount = **(cook's per-meal price + 10% commission) × working days in the month** (D-07, D-08, D-09, D-16). | `[00:44]`, D-07, D-08, D-09, D-16 | Q-03 |
| FR-03 | A subscription can be **shared by a group** (flatmates or family). | `[01:29]` | Q-04 |
| FR-04 | Subscriber can view the cook's **weekly menu**. | `[01:51]` | |
| FR-05 | Subscriber can record **dietary needs**: allergies (for example, peanut) and Jain food (no onion, no garlic). | `[01:29]` | Q-05 |
| FR-06 | **New customers get a free trial.** | `[03:21]` | Q-06 |
| FR-07 | The free trial must be **limited to once per person**. A pilot user took the free trial 4 times. | `[03:33]`, `[03:36]` | Q-07 |
| FR-08 | **Referral:** a subscriber who brings a friend gets a reward. *The reward is not decided.* | `[03:21]` | Q-08 |

### 4.2 Subscription Changes (Customer app)

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-10 | Subscriber can **skip a day**. | `[00:44]` | |
| FR-11 | Subscriber can **pause** the subscription (for example, holidays). | `[00:44]` | Q-09 |
| FR-12 | Subscriber can **change the delivery address for a day** (for example, "send it to my other office today"). | `[00:44]` | Q-10 |
| FR-13 | Changes must be made **before a cut-off**, because cooks buy ingredients at the market early in the morning. The cut-off is **15 minutes before the cook starts cooking** (D-02, D-10). | `[01:06]`, D-02, D-10 | Q-11b |
| FR-14 | A customer can still cancel **after the cut-off** (for example, waking up with a fever), but **the customer pays for that meal**. The meal is **not delivered**, and the **cook is paid in full** for it (D-03, D-11). | `[01:09]`, D-03, D-11 | |
| FR-15 | Customers pay **only for meals actually received**. Meals skipped or paused before the cut-off, and meals not delivered, must not be charged. **Exception:** cancellations after the cut-off are charged (FR-14). | `[01:19]`, D-03 | Q-13 |

> **Resolved (D-03):** Rahul asked "then who pays for the sabzi?" `[01:17]` when a customer cancels late. **The customer pays.** The meal is not delivered, and the cook is paid in full (D-11).

### 4.3 Cook Operations (Cook app)

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-20 | Cook publishes their **menu for the week**. | `[01:51]` | Q-14 |
| FR-21 | Cook declares **how many meals they can make** (capacity). | `[01:51]` | Q-15 |
| FR-22 | The system must **never assign more meals than the declared capacity**. This is a hard rule: two cooks were lost in the pilot over it. | `[01:51]` | |
| FR-23 | Cook sets and **changes their own prices**. Dabba does not control pricing. A price change applies to existing subscribers **from their next month**; the month already paid stays at the old price (D-12). | `[02:27]`, D-12 | |
| FR-24 | Cook is **paid weekly**. | `[02:27]` | Q-17 |
| FR-25 | Cook can report that **they cannot cook on a day** (sick, gas cylinder empty, festival). | `[02:14]` | Q-18 |

### 4.4 Cook Unavailability & Backup (system)

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-30 | When a cook cannot cook, the **system must arrange meals from other cooks automatically**. Today this is done by phoning cooks manually. The system picks the **nearest cook** with spare capacity (D-13). | `[02:14]`, `[02:27]`, D-13 | Q-19c |
| FR-31 | Backup assignment must **never** exceed a backup cook's **capacity** (FR-22). If no cook has spare capacity, the capacity rule wins over the lunch guarantee (D-05), and the customer gets a **refund for that meal** (D-14). | FR-22, D-05, D-14 | |
| FR-32 | The backup cook's menu **must match the subscriber's dietary needs** (FR-05). Cooks who don't match are skipped, even if nearer (D-15). | FR-05, D-15 | |
| FR-33 | For a backup meal, the **customer pays the original cook's price**, the **backup cook is paid their own price**, and **Dabba absorbs any difference** (D-19). | D-19 | |

### 4.5 Delivery (Rider app)

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-40 | Riders **pick up from multiple kitchens** and **deliver by 12:30 PM** (D-18). | `[02:44]`, D-18 | Q-20 |
| FR-41 | Meals travel in **reusable steel boxes that must come back**. The system must track boxes, because many are being lost. | `[02:44]` | **Q-21** |
| FR-42 | Support offices where **riders are not allowed past reception**. | `[02:44]` | Q-22 |
| FR-43 | The rider app must **work without network**, for example in an IT park basement. The rider must be able to mark a delivery offline and **clearly see whether it was recorded**. Today the app hangs and the rider doesn't know whether the delivery was marked. | `[02:44]`, `[03:12]` | Q-23 |

### 4.6 Service Failures & Compensation

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-50 | If food is **late, wrong or missing**, the customer must be **compensated** (D-06). Food is **late** if delivered more than **15 minutes after 12:30 PM** (that is, after 12:45 PM) (D-17, D-18). Compensation is a **full refund of that meal** for late, wrong or missing food alike (D-20). | `[03:36]`, D-06, D-17, D-18, D-20 | Q-24a |
| FR-51 | The cost of compensation is borne by **whoever caused the failure** (cook, rider or other). | `[03:36]` | |
| FR-52 | The system must record enough evidence to **decide fault** between kitchen and rider. Today riders and kitchens blame each other ("kitchen gave late" vs "rider came late"). **Fault is decided automatically from app timestamps**: cook marks *ready*, rider marks *picked up* and *delivered* (D-21). | `[03:49]`, `[03:53]`, D-21 | Q-25a |

### 4.7 Ratings & Order Allocation

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-60 | Customers can **rate** cooks. | `[03:53]` | Q-26 |
| FR-61 | **Higher-rated cooks get more orders.** | `[03:53]` | Q-27 |
| FR-62 | **New cooks must still get a fair chance** at orders, so that new cooks keep joining. | `[03:53]` | Q-27 |

### 4.8 Operations (Ops app)

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-70 | Ops must **learn about problems before the customer calls**: proactive alerts instead of WhatsApp groups. | `[04:08]` | **Q-28** |

### 4.9 Finance & Reconciliation

| ID | Requirement | Source | Open |
|---|---|---|---|
| FR-80 | **Month-end books must tally to the rupee.** This covers advance payments, refunds, cook payouts, and "all of it". | `[04:17]` | Q-29 |
| FR-81 | Platform **commission of 10%** on every meal, **added on top of the cook's price**: the customer pays cook's price + 10%, and the cook receives 100% of their price (D-04, D-09). | `[03:21]`, D-04, D-09 | |
| FR-82 | Money flows to track: subscriber advance, refunds and credits for unconsumed or failed meals, compensation (FR-50), weekly cook payouts (FR-24), commission, referral rewards (FR-08). | Combined from above | Q-29 |

---

## 5. Business Rules (stated in the call)

| ID | Rule | Source |
|---|---|---|
| BR-01 | Subscriber is guaranteed lunch on every working day, **except when no cook has spare capacity** (BR-03 wins, D-05). | `[02:04]`, D-05 |
| BR-02 | Customer pays only for what they actually receive, **except cancellations after the cut-off, which the customer pays for** (D-03). | `[01:19]`, D-03 |
| BR-03 | Never assign a cook more meals than their declared capacity. **This rule overrides the lunch guarantee** (D-05). | `[01:51]`, D-05 |
| BR-04 | Cooks control their own prices. | `[02:27]` |
| BR-05 | Cooks are paid weekly. | `[02:27]` |
| BR-06 | Free trial: one per person (no repeat abuse). | `[03:36]` |
| BR-07 | Whoever caused a failure bears the compensation cost. | `[03:36]` |
| BR-08 | Ratings drive more orders, but new cooks must get a chance. | `[03:53]` |
| BR-09 | Changes (skip, pause, address change) must be made at least **15 minutes before the cook starts cooking**. | D-02, D-10 |
| BR-10 | Platform commission is **10% per meal**, added on top of the cook's price. | D-04, D-09 |
| BR-11 | Lunch is the only meal offered. | D-07 |
| BR-12 | Working days are Monday to Friday. | D-16 |
| BR-13 | Lunch is delivered by 12:30 PM; more than 15 minutes after that counts as late. | D-17, D-18 |
| BR-14 | Late, wrong or missing food = full refund of that meal, charged to whoever caused it. | D-20, BR-07 |
| BR-15 | Commission is added on top of the cook's price; the cook receives 100% of their own price. | D-09 |
| BR-16 | Backup cook = nearest cook with spare capacity whose menu matches the subscriber's diet. | D-13, D-15 |

### 5.1 Conflicts between stated rules (need a decision)

| # | Conflict | Related |
|---|---|---|
| C-1 | ~~Guaranteed lunch (BR-01) vs capacity cap (BR-03)~~ **Resolved (D-05):** the capacity cap wins. The customer gets a refund for that meal (D-14). | FR-31 |
| C-2 | ~~Flexible cut-off vs cook has already bought ingredients~~ **Resolved (D-03):** the customer pays for cancellations after the cut-off; the meal isn't delivered and the cook is paid in full (D-11). | FR-14 |
| C-3 | ~~Cook sets own price vs backup cook~~ **Resolved (D-19):** customer pays the original price, backup cook gets their own price, Dabba absorbs the difference. | FR-33 |
| C-4 | ~~Cook changes price vs advance monthly payment~~ **Resolved (D-12):** new price applies from the subscriber's next month. | FR-23 |

---

## 6. Launch Scale

| Item | Value | Status |
|---|---|---|
| Cooks at launch | **15** | Confirmed (D-01) |
| Subscribers at launch | 2,000 | Stated `[04:33]` |
| Ops team | 3 people (Rahul + 2) | Stated `[04:08]` |

---

## 7. Non-Functional Requirements (stated or directly implied)

| ID | Requirement | Source |
|---|---|---|
| NFR-01 | **Offline-first rider app** with an unambiguous sync status per delivery. | `[03:12]` |
| NFR-02 | **Financial accuracy:** every transaction is traceable; month-end totals reconcile exactly. | `[04:17]` |
| NFR-03 | Morning-critical timing: cut-offs, cook unavailability handling and dispatch must work reliably before cooks shop and before lunch. | `[01:06]`, `[02:44]` |
| NFR-04 | Sized for the launch scale in Section 6. | `[04:33]` |

> Security, availability targets, languages (the speakers mix Hindi and English), platforms (Android, iOS or web) and accessibility were **not discussed**. See Q-32 and Q-33.

---

## 8. Out of Scope / Not Discussed

The call ended before these were covered. **They are not out of scope by decision.** They simply have no requirements yet:

- Pricing structure and commission rate (Shatakshi asked "are we on pricing?" and was deferred `[02:39]`)
- Delivery timeline and launch date (cut off mid-question `[04:37]`)
- Payment gateway and payment methods
- Cook onboarding and verification, food safety or hygiene checks
- Rider employment model, rider pay, and rider assignment and routing
- Notifications channel (push, SMS or WhatsApp)

---

## 9. Success Signals Mentioned

- No cook is overloaded beyond capacity (pilot lost 2 cooks) `[01:51]`
- No manual phone-around when a cook drops out `[02:14]`
- Fewer lost steel boxes `[02:44]`
- No repeat free-trial abuse `[03:33]`
- Ops hears about problems before customers do `[04:08]`
- Month-end books tally to the rupee `[04:17]`

---

## 10. Open Questions

Priority: **P1** = blocks design of a core flow; **P2** = needed before build of that feature; **P3** = can be decided later.

### Subscription & customer

| ID | P | Question |
|---|---|---|
| Q-01 | P2 | How is "near" defined: a radius in km, delivery zones, or areas the riders serve? Which city or cities at launch? |
| Q-03 | P2 | Can a subscriber switch cooks mid-month? Can they cancel mid-month, and is the unused advance refunded or kept as credit? |
| Q-04 | P2 | Group subscription: one payer or split payment? One delivery address or several? Can each member have different dietary needs or skip separately? |
| Q-05 | P2 | Dietary needs: is this a fixed list (allergies, Jain, veg/non-veg?) or free text? Must a cook declare which needs their menu can meet? |
| Q-06 | P2 | What is the free trial: how many days or meals, and does it need payment details upfront? |
| Q-07 | P2 | How is "one trial per person" enforced: phone number, payment method, address, device? |
| Q-08 | P3 | Referral reward: what is it (credit, free meals), who gets it (referrer, friend or both), and when (on signup or first paid month)? |
| Q-09 | P2 | Pause: minimum and maximum length? Does a pause extend the subscription end date or create credit/refund? |
| Q-10 | P2 | Address change: any address, or only within the same delivery zone? Is there an extra charge? |
| Q-11b | P2 | The cut-off is 15 minutes before the cook starts cooking (D-10). Each cook may start at a different time: does each cook set their own cooking start time, or is there one fixed time for all? |
| Q-13 | P2 | Money for meals not received: refunded to the payment method, or kept as credit for next month? |

### Cook

| ID | P | Question |
|---|---|---|
| Q-14 | P2 | Is the menu one dish per day for all subscribers, or do subscribers choose? By when must the next week's menu be published, and can it change mid-week? |
| Q-15 | P2 | Is capacity set per day or per week? Can a cook change capacity after subscribers have signed up? |
| Q-17 | P2 | Weekly payout: which day, after deducting commission and penalties? Is there a hold period for disputes? |
| Q-18 | P2 | How much notice must a cook give when they cannot cook? Are there consequences for frequent or late drop-outs? |
| Q-19c | P3 | "Nearest" to what: the subscriber's delivery address or the original cook's kitchen? |

### Delivery

| ID | P | Question |
|---|---|---|
| Q-20 | P2 | Delivery is by 12:30 PM (D-18). **Still open:** how are riders assigned to routes: manually by ops or automatically? Are riders employees, contractors, or a third-party service? |
| Q-21 | P2 | Box tracking: does each box have an ID (QR or barcode)? When is the empty box collected (next day's delivery)? What happens if a subscriber doesn't return a box: a deposit, or a charge? |
| Q-22 | P2 | Reception drop-off: what counts as "delivered" (photo, receptionist name, OTP)? How is the subscriber notified? |
| Q-23 | P2 | Offline proof of delivery: what must the rider capture (timestamp, photo, OTP)? How long can a rider stay offline before sync? |

### Failures, ratings, ops

| ID | P | Question |
|---|---|---|
| Q-24a | P2 | "Late" and the refund are decided (D-17, D-20). What counts as "wrong" food: wrong dish, diet violation, spilled or damaged? How does the customer report it (in-app, photo)? |
| Q-25a | P2 | Fault is decided from timestamps (D-21). If a cook or rider disagrees, can they dispute it, and who reviews? If the timestamps are missing (for example, rider offline), who is at fault? |
| Q-26 | P3 | Rating: what scale, rated per meal or per week, and can riders also be rated? |
| Q-27 | P2 | How should allocation balance top-rated cooks against new cooks (for example, a boost period for new cooks)? Does allocation happen when a subscriber picks a cook, or only for backup orders? |
| Q-28 | P2 | Which problems should alert ops? For example: cook drop-out, no backup found, rider not checked in, delivery late, box not returned, payment failed. |

### Finance & general

| ID | P | Question |
|---|---|---|
| Q-29 | P2 | Which month-end reports does finance need? Is there an existing accounting tool to export to? Are GST or invoicing needed? |
| Q-30 | P2 | Does finance use the Ops app or a separate finance view? |
| Q-32 | P2 | Platforms: native mobile apps (Android/iOS) or web? Which app goes on which platform? |
| Q-33 | P3 | Languages to support (English, Hindi, regional)? |
| Q-35a | P2 | All 4 apps are in the first release (D-22). What is the target launch date? (The question was cut off `[04:37]`.) |

---

## 11. Transcript Interpretation Notes

The transcript is auto-generated. These readings were assumed and **need confirmation**:

| Transcript text | Interpreted as | Time |
|---|---|---|
| "home books" | home **cooks** | `[00:15]` |
| "so the bar. that's the name. Dabba" | product name is **Dabba** | `[00:15]` |
| "near buy" | **nearby** | `[00:44]` |
| "paws" | **pause** | `[00:44]` |
| "energies, like peanut" | **allergies** | `[01:29]` |
| "jane" | **Jain** (no onion, no garlic) | `[01:29]` |
| "guaranteed launch" | guaranteed **lunch** | `[02:04]` |
| "writers past reception" | **riders** | `[02:44]` |
| "permission on every meal" | **commission** on every meal | `[03:21]` |
| "what's up groups" | **WhatsApp** groups | `[04:08]` |
| "fifteen cooks" / "fifty" | **15 cooks** (confirmed, D-01) | `[04:33]` |
| `[inaudible]` | text lost: how manual backup calling went | `[02:14]` |
| `[crosstalk]` | text lost: partly recovered at `[03:12]` ("hangs") | `[02:44]` |

---

## 12. Next Steps

1. All P1 questions are answered. Answer the P2 questions before building the related features.
2. Hold the follow-up call that was promised `[04:49]` to cover pricing, timelines and the topics in Section 8.
3. Update this document to v0.4 with the answers.

---

## 13. Decisions Log

Answers given by the client after the call (2026-12-16).

| ID | Question | Decision | Affects |
|---|---|---|---|
| D-01 | Launch scale: 15 or 50 cooks? | **15 cooks** | Section 6 |
| D-02 | Cut-off for skip, pause, address change | **15 minutes** | FR-13, BR-09 |
| D-03 | Who pays for a cancellation after the cut-off? | **The customer** | FR-14, FR-15, BR-02 |
| D-04 | Platform commission | **10% per meal** | FR-81, BR-10 |
| D-05 | Lunch guarantee vs never overloading a cook | **Never overload a cook** wins | FR-31, BR-01, BR-03, C-1 |
| D-06 | Late, wrong or missing food | **Customer is compensated** (details: D-17, D-20, D-21) | FR-50 |
| D-07 | Which meals? | **Lunch only** | FR-02, BR-11 |

Answers given by the client to multiple-choice questions (2026-12-16).

| ID | Question | Decision | Affects |
|---|---|---|---|
| D-08 | How is the monthly subscription priced? (Q-02) | **Per-meal price × working days** in the month | FR-02 |
| D-09 | How is the 10% commission applied? (Q-16a) | **Added on top** for the customer; the cook gets 100% of their price | FR-02, FR-81, BR-10, BR-15 |
| D-10 | The 15-minute cut-off is before what? (Q-11a) | **Before the cook starts cooking** | FR-13, BR-09 |
| D-11 | Late cancellation: what happens to the meal? (Q-12a) | **Not delivered; cook paid in full** | FR-14, C-2 |
| D-12 | When does a cook's price change apply? (Q-16b) | **From the subscriber's next month** | FR-23, C-4 |
| D-13 | How is the backup cook picked? (Q-19a) | **Nearest cook** with spare capacity | FR-30, BR-16 |
| D-14 | No backup cook has capacity: what does the customer get? (Q-19b) | **Refund for that meal** | FR-31, C-1 |
| D-15 | Must the backup cook match the subscriber's diet? | **Yes**: skip cooks who don't match | FR-32, BR-16 |
| D-16 | What is a working day? (Q-34) | **Monday to Friday** (the option to exclude public holidays was not chosen) | FR-02, BR-12 |
| D-17 | How late counts as "late"? (Q-24) | **More than 15 minutes** after the delivery time | FR-50, BR-13 |
| D-18 | Delivery deadline (Q-20) | **12:30 PM** | FR-40, FR-50, BR-13 |
| D-19 | Backup cook's price differs: who pays what? (C-3) | **Customer pays the original price; backup cook gets their own price; Dabba absorbs the difference** | FR-33, C-3 |
| D-20 | Compensation for late, wrong or missing food (Q-24) | **Full refund of that meal** | FR-50, BR-14 |
| D-21 | How is fault decided between kitchen and rider? (Q-25) | **App timestamps** (cook: ready; rider: picked up, delivered) | FR-52 |
| D-22 | What goes in the first release? (Q-35) | **All 4 apps**: customer, cook, rider, ops | Section 2 |
