# KodiSalama White-Label Rental Platform PRD

Dec 6, 2026 · @ActionPulse.ai

## Build instructions (initial prompt)

This is the prompt to hand the builder. It describes one product that any apartment owner can run under their own brand. The Kwa Vonza records serve only as the reference for structure and real-world edge cases.

**FUNCTIONAL WHITE-LABEL RENTAL APARTMENT MANAGEMENT PLATFORM – "KODISALAMA" (WORKING NAME)**

Develop a secure, mobile-first, multi-tenant web platform that any rental apartment owner in Kenya can subscribe to and run under their own name, logo, colours and web address. It replaces the Word rent book, WhatsApp threads and phone calls between the owner, the house manager and tenants.

Every owner account is fully isolated and connects its own M-Pesa paybill. Each account gets three interfaces:

- an **Admin Dashboard** for the owner,
- a **Management Dashboard** for the on-site house manager or caretaker,
- a **Tenant Portal** for current and prospective tenants, followed later by a branded tenant mobile app.

The platform must handle both kinds of apartment tenant:

- long-stay tenants billed monthly,
- fast-moving students billed per semester or per three-month term.

It tracks rent, metered water, fixed service charges, arrears, deposits and repair spending to the shilling. Its core promise, and the main sales pitch, is scam-proof rent. Rent can only reach the owner's verified paybill, and a payment only counts once Safaricom confirms it.

**Proposed platform sections:**

**Owner Onboarding & Branding** – Sign-up wizard:

- business name, logo, brand colours, subdomain or custom domain, and SMS sender name;
- paybill connection through Safaricom Daraja, with a test transaction;
- data protection consent texts;
- first property and units, by bulk import or form.

**Admin Dashboard – Portfolio Overview** – Expected vs collected this month, collection rate, arrears by age, occupancy, vacant days, units under repair, pending approvals, expenses, net income and estimated rental tax, for each property and for the whole portfolio.

**Admin – Properties & Units** – Add apartments and blocks.

- Each unit records its code, nickname, type (bedsitter, single room, 1 or 2 bedroom, shared student room), maximum occupants, water meter number, KPLC meter number and photos.
- Each unit has a charge plan: rent, water at a rate per unit, garbage KSh 300 or the owner's amount, and optional charges such as Wi-Fi.
- Statuses: Available, Reserved, Occupied, Notice given, Under repair, Off-market, Archived. A unit taken out for repairs drops off listings automatically, and removed units are archived, never deleted.

**Admin – Billing Rules** – Lease types (monthly, semester or three-month term, custom), due day, grace days, part-month rule, deposit amount and rule, booking fee, holiday holding fee, and late fee only where the agreement allows it. Each property has its own academic calendar.

**Admin – Collection Account (locked)** – The owner's own paybill and registered business name. Only the owner can change it, using two-factor sign-in plus a cooling-off period, and every tenant is told of any change in the app. Managers can never edit it.

**Admin – Approvals** – Expenses above a limit, discounts and waivers, payment plans, cash receipts, deposit deductions and refunds, rent changes and opening balances. Each one carries its photos and receipts.

**Admin – Reports & Statements** – Monthly owner statement (PDF), rent roll, tenant and unit ledgers, arrears ageing, water consumption, expenses by unit and category, repair cost per unit, income lost to vacancy, and net income. A weekly WhatsApp summary goes to the owner.

**Admin – Tax & Compliance** – A monthly residential rental income tax estimate with a reminder to file by the 20th, a register of KRA property numbers, eTIMS-ready income exports, a non-resident owner flag, and data protection settings (consent, retention and access log).

**Admin – Users & Roles** – Owner, co-owner, house manager, caretaker and accountant (read-only), with a full audit log.

**Admin – Agreement Templates** – Lawyer-reviewed templates on the owner's letterhead, with fields that fill in automatically: tenant, unit, rent, deposit, dates, house rules and the official paybill. Each template has a Kiswahili summary.

**Management Dashboard – Today Board** – Rent due and overdue, water readings due, move-ins and move-outs, viewings, open repair tickets and inspections due.

**Management – Unit Board** – A colour-coded grid by block and floor. Tapping a unit opens its tenant, balance, last water reading, condition score and history.

**Management – Leads & Allocation** – A lead pipeline:

1. Enquiry
2. Viewing
3. Unit offered
4. Booking fee paid
5. Agreement signed
6. Moved in

The manager assigns houses to leads. Holds expire automatically, and a waitlist fills next term's rooms.

**Management – Tenant Onboarding** – Profile, ID or student ID, institution, guardian or sponsor, next of kin, co-tenants and consent. The manager generates and prints the agreement with the tenant's name and details filled in automatically, then records the opening meter readings and the move-in inspection.

**Management – Water Readings** – A monthly reading for each unit, with a meter photo. The system checks it is above the last reading, raises a warning on unusual use, and adds the water bill to the next invoice.

**Management – Rent & Arrears Desk** – Tenant ledgers, Safaricom-confirmed payments arriving automatically, and cash recorded only with a receipt photo and owner approval. The manager can also run payment plans and send reminders.

**Management – Inspections** – A room-by-room checklist scored 1–5, with timestamped photos, at move-in, mid-term and move-out. At move-out the two inspections are compared side by side.

**Management – Repairs & Expenses** – Repairs run as tickets:

1. A ticket is opened.
2. The manager adds a quote, and the owner approves it.
3. A fundi is assigned and the unit is set to "Under repair".
4. Before and after photos and receipts are recorded.
5. The cost is charged to the unit, or billed to the tenant for damage.

Petty cash and common-area costs are recorded with receipts.

**Management – Move-out & Deposit** – Notice, exit inspection, final water reading, itemised deductions with receipts, owner approval, refund by M-Pesa, then cleaning before the unit is listed again.

**Tenant Portal – Available Units** – Branded public listing of vacant units: photos, price per month or per term, what's included, and distance to campus. Students can book alone or as a pair, and pay the booking fee by M-Pesa.

**Tenant Portal – My Home** – Unit, agreement, statement (rent, water and garbage shown separately), next due date, receipts and water usage history.

**Tenant Portal – Pay** – Pay starts an M-Pesa prompt from the owner's verified paybill, with the amount and account filled in. The screen shows the exact business name the tenant should see on the prompt. Guardians can pay through a "Pay for my child" link, and tenants get a guide to setting up M-Pesa Ratiba.

**Tenant Portal – Verify a Payment Request** – Paste any number or message to check whether it's official. "Report a scam" alerts management and warns all tenants.

**Tenant Portal – Repairs, Notices, Agreement, Move-out** – Report issues with photos, read official notices, accept the agreement (checkbox plus SMS code), and give notice and track the deposit refund.

**Future – Branded Tenant Mobile App** – Android first. Everything in the portal, plus push notifications, offline receipts and signing inside the app. Installing the app becomes part of moving in.

**Important functionality:**

- **White-label multi-tenancy:** one codebase. Each owner has isolated data, their own branding, domain, paybill, SMS sender name, letterhead and templates. A platform super-admin handles subscriptions, plan limits and support.
- **Scam-proof payments:** direct Daraja connection to the owner's paybill.
  - Payment prompts are only ever started by the tenant.
  - Unknown account references are rejected through C2B validation.
  - Balances update only from Safaricom confirmations, never from screenshots or forwarded messages.
  - SMS never contain a paybill number, and links go only to the owner's official domain.
  - Payment details can never change by message or phone call, and the agreement says so.
- **Billing engine:** monthly and term leases, part-month rent, metered water billing, fixed charges and joint tenants.
  - Part-payments are applied oldest charge first, and credit carries forward.
  - Tenants can transfer between units with their balance.
  - Rent changes take effect from a set date.
  - The system calculates every balance; nobody types one.
- **Arrears:** grouped by age, with automatic reminders before, on and after the due date, payment plans, and guardian alerts with consent.
  - Escalation follows a lawful path: reminder, then demand letter, then notice, then tribunal referral.
  - The platform has no lockout or utility-cutting features.
- **Student logic:** academic calendar, renewal offers before the term ends, holiday options, and next-term deposits. Expected payment dates can be set around HELB disbursements, and many move-outs can be processed together.
- **Agreements:** the tenant's name and details print automatically, and every version is saved. Electronic acceptance uses checkbox plus SMS code, a timestamp and a tamper-evident record.
- **Communication:** SMS, WhatsApp Business templates and in-app messages from the owner's brand, in English and Kiswahili, all logged per tenant.
- **Mobile and offline:** runs well on low-end Android phones. Readings, inspections and tickets work offline and sync later, and every photo is timestamped.
- **Security and data protection:** role-based access, two-factor sign-in for owners, encrypted ID documents, a full audit trail and a data retention policy.
- **Migration:** import existing rent books and spreadsheets, then confirm opening balances with tenants before launch.

The platform should not simply be a digital rent book. It should make rent impossible to divert, catch arrears before they become two-year debts, bill water fairly from real readings, and let any owner, however far away, run their apartments with the evidence and approvals in their own hands, under their own brand.

## Overview

KodiSalama is a subscription platform that NeuraFlow sells to rental apartment owners, branded as each owner's own system. It targets owners of 10–200 units who run their buildings through a caretaker or house manager. Most of them use a notebook, a Word file or WhatsApp today.

**Pilot reference (Kwa Vonza, Kitui).** The owner's 2019–2025 rent book is a good picture of what goes wrong:

| Problem | Evidence in the rent book | What the platform does |
| --- | --- | --- |
| Debts left to grow | One unit had been listed as defaulting since November 2023, and still owed KSh 38,800 in December 2025 | Arrears grouped by age, automatic reminders, payment plans |
| Balances worked out by hand | 20,700 − 13,000 written as 7,000; a balance changed by KSh 700 between months with no new charge | Balances are always calculated by the system, never typed |
| Many small part-payments | Seven instalments of KSh 500–3,000 in two months | Each payment applied automatically to the oldest charge first |
| Deposits used informally | Paid in instalments, used as rent, deducted for repainting | A separate deposit ledger, with receipts for every deduction |
| Discounts given informally | "1,600 discount" with no approval recorded | Discounts and waivers need the owner's approval |
| Self-help enforcement | "House locked", "Personal items withheld" (2020) | A lawful escalation path, with no lockouts |
| Shared units and transfers | Two tenants on one unit; a tenant moved across three units | Joint tenants, and transfers that carry the balance |

On the December 2025 sheet, about KSh 90,000 was outstanding across six tenants, against roughly KSh 153,000 expected each month. These figures are estimated from the remarks column.

**Positioning.** Several Kenyan tools already offer M-Pesa rent collection: Pangoni, M-PESA Bill Manager, Rent Rahisi, WinguRent. KodiSalama sets itself apart in five ways:

1. **Scam-proof rent for both sides.** Tenants can check any payment request, and forged confirmations are rejected.
2. **Owner's own brand.** The tenant deals with "Wisemuka Homes", not with a software vendor.
3. **Student and long-stay billing in one system.** Students pay per term, aligned to the academic calendar and HELB disbursements; long-stay tenants pay monthly.
4. **Fair water billing.** Every reading is backed by a meter photo.
5. **Evidence for a remote owner.** Inspections, repairs and approvals all come with photos and receipts.

## Goals and success metrics

Success means owners collect more rent on time, with no diverted payments, and spend less time chasing tenants. Each target below is measured per owner account 90 days after go-live.

| Goal | Metric | Target |
| --- | --- | --- |
| Collect on time | Share of rent paid within the grace period | 85% or more |
| Shrink arrears | Arrears older than 60 days, compared with go-live | Down 50% |
| Stop diverted rent | Payments sent to a non-official account and reported | Zero |
| End disputed balances | Balance disputes still open after 7 days | Fewer than 2 a month |
| Fill vacancies fast | Average days a unit stays vacant between tenants | Under 14 days (students: next term filled before the current term ends) |
| Bill water fairly | Water bills backed by a meter photo | 100% |
| Move tenants online | Share of tenants paying through the portal prompt | 70% or more |
| Grow the product | Paying owner accounts in the first 12 months | 20 (open: confirm the target) |

## White-label model

One codebase serves every owner. Each owner account is an isolated workspace with its own brand, paybill, users and data.

**Account levels**

| Level | Who | Can do |
| --- | --- | --- |
| Platform (NeuraFlow) | Super-admin and support | Create and suspend owner accounts, set plans and limits, view usage and billing. Sees an owner's tenant data only through a logged, time-limited support session the owner has approved. |
| Owner account | One landlord or company, e.g. Wisemuka Limited | Brand, paybill, properties, users, templates, reports |
| Property | A building or compound | Units, academic calendar, manager assignment |

**What each owner brands**

- Display name, logo, colours and favicon.
- Subdomain (*wisemuka.kodisalama.co.ke*) or their own domain, with SSL issued automatically.
- SMS sender name, registered through the SMS provider (about 2–3 weeks).
- WhatsApp Business number (optional).
- Letterhead and agreement templates.
- Receipt and statement layout.
- Email sender address.
- Branding of the tenant app later: one app with the owner's theme in phase 3, separate store listings for large owners.

**What owners can configure.** Lease types, charge types and rates, water tariff (per unit or tiered), garbage amount, due day and grace days, part-month rule, deposit rule, late fee (only if the agreement allows it), reminder schedule, approval limits, academic calendars, inspection checklist items, and the categories used for repairs and expenses.

**Pricing.** The tiers below are draft proposals to test with the pilot owner.

| Plan | Units | Monthly fee | Includes |
| --- | --- | --- | --- |
| Starter | Up to 30 | KSh 1,500 | Back office, portal, SMS reminders (bundle), one property |
| Growth | Up to 100 | KSh 4,000 | Several properties, WhatsApp, guardian payments, tax exports |
| Pro | 100+ | KSh 40 per unit | Own domain, branded app listing, API, priority support |

The setup fee covers the Daraja go-live, data migration and template review. SMS beyond the bundle is billed at cost plus margin. The platform never takes a cut of rent: money goes straight to the owner's paybill, which builds trust and keeps NeuraFlow outside payment-handling regulation.

## Personas and roles

Five people use the platform day to day. The owner holds every financial lever; the manager runs operations and can never redirect money.

| Persona | Situation | Needs most |
| --- | --- | --- |
| Remote owner | Lives in Nairobi or abroad; 20–100 units; relies on a manager | Collections at a glance, approvals with photos, no diverted rent |
| House manager or caretaker | On site; a low-end Android phone; patchy data | Quick readings, receipts, inspections, a list of who owes |
| Long-stay tenant | Working adult; pays monthly; has stayed for years | Clear statement, easy payment, repairs fixed |
| Student tenant | 18–24; HELB or parents pay; 3–4 month terms | Room booking, payment per term, sharing a room, deposit back fast |
| Guardian or sponsor | Parent paying for a student | A safe payment link and receipts |

**Permissions**

| Action | Owner | Co-owner | Manager | Caretaker | Accountant |
| --- | --- | --- | --- | --- | --- |
| Change paybill or branding | Yes | No | No | No | No |
| Add or archive properties and units | Yes | Yes | No | No | No |
| Set a unit Under repair or Available | Yes | Yes | Yes | No | No |
| Allocate units to leads, onboard tenants | Yes | Yes | Yes | No | No |
| Record water readings, inspections, tickets | Yes | Yes | Yes | Yes | No |
| Record cash (pending approval) | Yes | Yes | Yes | No | No |
| Approve discounts, expenses above limit, refunds | Yes | Yes | No | No | No |
| Edit a confirmed payment | No one | No one | No one | No one | No one |
| View reports and exports | Yes | Yes | Own property | No | Yes |

## System map

&#91;embedded content: system map · platform, owner account, three interfaces, shared services\]

The owner sets the rules and approves; the manager runs the building; tenants pay and report. Every owner account uses the same services, but each connects its own paybill and sender name.

## Admin Dashboard (owner)

The owner's dashboard answers three questions: what came in, who owes, and what needs my approval.

| ID | Requirement | Priority |
| --- | --- | --- |
| A1 | Onboarding wizard: brand, domain, sender name, Daraja paybill connection with a KSh 1 test payment, first property, import of units and tenants from Excel | Must |
| A2 | Portfolio overview: expected vs collected, collection rate, arrears by age (0–30, 31–60, 61–90, 90+ days), occupancy, vacant days, units under repair, pending approvals; filters by property and month | Must |
| A3 | Properties: create, edit and archive; location, photos, type (family apartments, student hostel, mixed), assigned manager, academic calendar | Must |
| A4 | Units: code, nickname, type, maximum occupants, water and KPLC meter numbers, charge plan, status; bulk add (e.g. "Block B, floors 1–3, 4 units each") | Must |
| A5 | Remove for repair: set a unit to Under repair, Off-market or Archived, with a reason and an expected return date. It disappears from listings and stops billing while vacant. | Must |
| A6 | Charge plans and rent versions with effective dates; a rent change notice goes out to affected tenants | Must |
| A7 | Locked collection account: change only with two-factor sign-in and a 48-hour cooling-off; tenants are notified in the app | Must |
| A8 | Approval inbox: expenses above the limit, discounts and waivers, payment plans, cash receipts, deposit deductions and refunds, opening balances; approve or decline with a comment, from the phone | Must |
| A9 | Reports: owner statement PDF, rent roll, ledgers, arrears ageing, water use, expenses, repair cost per unit, vacancy loss, net income; CSV and PDF export | Must |
| A10 | Weekly WhatsApp or email summary to the owner | Should |
| A11 | Tax: monthly rental income tax estimate on residential rent, reminder for the 20th, register of KRA property numbers, eTIMS-ready export, non-resident flag | Should |
| A12 | Users and roles; audit log of every change, viewable and exportable | Must |
| A13 | Agreement and notice templates on the owner's letterhead, with merge fields | Must |
| A14 | Branding settings and a live preview of the tenant portal | Must |

## Management Dashboard (house manager)

The manager's dashboard is built for one-handed use on a cheap Android phone. Every action takes three taps or fewer and works offline.

| ID | Requirement | Priority |
| --- | --- | --- |
| M1 | Today board: due today, overdue, readings due, move-ins and move-outs, viewings, open tickets, inspections due | Must |
| M2 | Unit board: colour grid by block and floor (Occupied, Available, Reserved, Notice, Repair, Arrears); tap a unit for its detail | Must |
| M3 | Leads: capture from walk-in, WhatsApp, a portal booking or a referral; stages from Enquiry through Viewing, Offered, Booking paid and Signed to Moved in; assign a unit; holds expire after 48 hours (configurable); waitlist for next term | Must |
| M4 | Onboarding: profile, ID or student ID photo, institution and year, guardian, next of kin, co-tenants, consent; generate and print the agreement with all details filled in; opening meter readings; move-in inspection | Must |
| M5 | Water readings: monthly walk-route list; enter the reading plus a photo; reject a reading lower than the last; flag usage above 2× the unit's average; the bill posts to the next invoice | Must |
| M6 | Rent desk: tenant ledger, record cash (needs a receipt photo and goes to approval), propose payment plans, send a reminder | Must |
| M7 | Inspections: configurable checklist by room, each item scored 1–5 with photo and note; types are move-in, mid-term, move-out and ad hoc | Must |
| M8 | Repairs: ticket from a tenant, an inspection or the manager; category, urgency, quote, approval, fundi, status, before and after photos, receipts; the unit is set to Under repair automatically when the repair needs it vacant | Must |
| M9 | Expenses: petty cash and common-area costs with a receipt photo and category, approved above the limit | Must |
| M10 | Move-out: notice date, exit inspection comparison, final water reading, deductions list, send for approval, M-Pesa refund, then a cleaning task before relisting | Must |
| M11 | Notices: broadcast by SMS, WhatsApp and the app to a property, a block or arrears tenants (e.g. water rationing) | Should |
| M12 | Communication log for each tenant (all messages, calls noted) | Should |
| M13 | Bulk end-of-term processing: list all student move-outs for the term, schedule inspections, track refunds | Should |

## Tenant Portal and mobile app

Tenants sign in with their phone number and an SMS code, so no password is needed. The portal shows only the owner's brand.

| ID | Requirement | Priority |
| --- | --- | --- |
| T1 | Public listing of available units: photos, price per month or per term, what's included (water metered, garbage KSh 300), sharing option, distance to campus, enquiry by WhatsApp | Must |
| T2 | Booking: choose a unit and term, add a roommate, pay the booking fee by M-Pesa prompt; the hold is confirmed by SMS | Should |
| T3 | My Home: unit, agreement, current balance, next due date, statement with rent, water and garbage shown separately, receipts, water usage chart | Must |
| T4 | Pay: the M-Pesa prompt to the owner's paybill, with amount and account filled in; the screen shows the business name to expect; part-payment allowed if the owner enables it | Must |
| T5 | Guardian link: a personal link per student that lets a parent pay and see receipts, with the student's consent | Should |
| T6 | Ratiba guide: how to set a standing order for rent | Could |
| T7 | Verify a request: paste a number, link or message; the portal confirms whether it is official; report a scam | Must |
| T8 | Repairs: report with category, photos and urgency; track status; rate the repair when done | Must |
| T9 | Agreement: read it, tick to accept, SMS code, download the signed PDF with its signing record | Must |
| T10 | Notices and messages from management | Must |
| T11 | Move-out: give notice, book the exit inspection, follow the deposit statement and refund | Should |
| T12 | Mobile app (phase 3): Android first, push notifications, offline receipts, signing in the app, camera for repair photos | Later |

## Payments and anti-scam design

Rent scams in Kenya run in both directions. Fake "new paybill" messages divert tenants' rent, and edited M-Pesa messages fake tenants' payments. KodiSalama closes both by making the platform the only place where a payment request starts and a payment is confirmed.

&#91;embedded content: rent payment flow · 4 steps, 1 check\]

Screenshots and forwarded M-Pesa messages never change a balance. Cash is the only manual entry, and it needs a receipt photo and the owner's approval.

| Threat | Control |
| --- | --- |
| Fake "new paybill" SMS or call to tenants | Paybill is locked to the owner (two-factor sign-in, 48-hour cooling-off). Platform SMS never contain a paybill. The agreement says payment details never change by message. The Verify tool checks any number or message. |
| Surprise M-Pesa prompts from scammers | Prompts only ever start from the tenant tapping Pay. The portal shows the exact business name to expect. |
| Phishing links | Links only go to the owner's domain, are personalised with the tenant's name and unit, and expire |
| Edited M-Pesa confirmation from a tenant | Balance changes only on Safaricom's confirmation callback, matched by receipt number and Transaction Status |
| Payment to a wrong or unknown account | C2B validation rejects it within Safaricom's 8-second window, before money leaves |
| Manager diverting rent to own number | Manager can't edit payment settings; cash needs a photo and approval; the owner sees every confirmation directly |
| Duplicate or replayed callbacks | Processed once only, keyed on the M-Pesa receipt number |

**Account format.** Each tenant pays to account `UNITCODE` (e.g. `PA1`), or a tenant code for joint units. The format is printed on every invoice, so walk-up paybill payments still match. Payments that can't be matched go to a review queue, never to a guessed tenant.

**Refunds.** Deposit refunds go out through M-Pesa B2C from the owner's account, after owner approval with two-factor sign-in.

**Scam alerts.** When a tenant uses "Report a scam", the manager is alerted. With one tap, a warning goes to all tenants in the property.

## Billing engine and arrears

Every lease carries its own billing cycle. Long-stay tenants are invoiced monthly, and students per term. The system calculates every balance; nobody types one.

**Lease types**

| Lease type | Who | Invoiced | Notes |
| --- | --- | --- | --- |
| Monthly | Long-stay tenants | On the 1st (or the owner's due day) | Rolls on until notice is given; part-month rent on move-in |
| Term | Students | At term start, or in two halves if the owner allows | Dates come from the property's academic calendar; HELB-aware expected-payment date |
| Three-month fixed | Short stays and interns | Upfront, or monthly within the term | Ends automatically and offers renewal 3 weeks before |
| Custom | Anything else | Owner-defined |  |

**Charges on each invoice**

- **Rent:** from the unit's rent version in force on the invoice date.
- **Water (metered):** (current reading − previous reading) × the owner's rate, with an optional minimum charge. The meter photo is attached to the bill line. Student term leases can bill water monthly as separate small invoices, or estimate it and settle at move-out (owner's choice).
- **Garbage:** a fixed KSh 300 a month per unit (the owner can change the amount).
- **Other:** Wi-Fi, security or penalties, only where configured and allowed by the agreement.

**Payment rules**

- Payments are applied oldest charge first. Within one invoice the order is water, then garbage, then rent; the owner can change this.
- An overpayment becomes credit on the next invoice.
- A part-month is charged by days (rent ÷ days in month × days occupied); the owner can switch to half or full month.
- Joint tenants: one ledger per unit with shared liability, or split shares per tenant.
- A transfer between units closes one ledger and carries its balance into the new lease.

**Arrears reminders and escalation**

| When | Action | Channel |
| --- | --- | --- |
| 3 days before due | Friendly reminder with a pay link | SMS, app |
| Due day | Invoice due | SMS, app |
| +3 days | Reminder | SMS, WhatsApp |
| +7 days | Reminder; the manager is told to follow up; guardian alerted if consent was given | SMS, WhatsApp, app |
| +14 days | Offer a payment plan | Manager call, logged |
| +30 days | Formal demand letter generated on the letterhead (owner approves) | PDF by SMS link, printed copy |
| +60 days | Notice to terminate, using the agreement's notice terms (owner approves) | PDF, printed copy |
| Beyond | Case file exported for the Rent Restriction Tribunal or a lawyer: ledger, notices sent, messages, agreement | PDF bundle |

The platform has no lockout, utility-cutting or seizure features. Lockouts and cutting utilities are unlawful in Kenya without a tribunal or court order. A deposit can only be applied to arrears with the owner's approval and a recorded reason.

**Student timing.** The manager can set an expected-payment date for each student, for example the HELB semester disbursement. Reminders pause until that date, then resume. The arrears report shows "awaiting HELB" separately from true arrears.

## Unit lifecycle, inspections and repairs

A unit moves through set statuses. Each change is logged with who made it, when, and why, so the owner always knows why a unit is not earning.

| Status | Meaning | Listed publicly | Billing |
| --- | --- | --- | --- |
| Available | Ready and vacant | Yes | None |
| Reserved | Held for a lead or a next-term booking | No | Booking fee only |
| Occupied | Active lease | No | Per lease |
| Notice given | Tenant leaving on a set date | Yes, from the vacate date | Per lease until the vacate date |
| Under repair | Being fixed; expected return date set | No | None |
| Off-market | Owner's choice (e.g. staff use) | No | None |
| Archived | Removed from the portfolio; history kept | No | None |

**Inspections.** The checklist covers walls and paint, doors and locks, windows and glass, sockets and switches, lights, taps, sink, toilet and shower, ceiling, floor, furniture (if furnished), water meter reading, KPLC meter reading and token balance, and keys handed over. Each item is scored 1–5 and can carry photos (timestamped, with GPS where available) and a note. Each unit gets an overall condition score, shown on the unit board.

**Move-out comparison.** The move-out inspection sits side by side with the move-in one. Items whose score dropped are highlighted, and each can become a deduction or a repair ticket with one tap.

**Repairs and expenses**

1. A ticket is opened by a tenant, from an inspection, or by the manager.
2. The manager adds a quote, with labour and materials shown separately.
3. Quotes above the owner's limit go to approval; smaller ones are approved automatically.
4. A fundi is assigned. If the repair needs the unit empty, it is set to Under repair with a return date.
5. Before and after photos and receipts are recorded.
6. The cost goes to the unit's expense history. If the damage was the tenant's, it is billed to the tenant or deducted from the deposit.

**Deposit ledger.** Each deposit is kept separate from rent. It records amount paid (including instalments), deductions, each with a reason, photo and receipt, the refund, and the date. The tenant gets an itemised deposit statement. Refunds are sent by M-Pesa B2C or recorded as manual, only after the owner approves. Deductions come with receipts, matching what the Landlord and Tenant Bill proposes.

**Reports.** Repair cost per unit over time, cost per turnover (move-out to relisting), days under repair, and the units most often repaired.

## Agreements and e-signature

The manager can print every agreement with the tenant's details already in it, and tenants can accept it electronically with proof that will stand up later.

**Merge fields:** owner's legal name and letterhead, tenant names (all co-tenants), ID number, phone, unit code and nickname, property address, lease type, start and end dates, rent, water rate, garbage amount, deposit, due day, notice period, official paybill and business name, house rules, signing date.

**Fixed clauses on every template**

- Rent is payable only to the stated paybill and business name.
- Payment details will never be changed by SMS, WhatsApp or phone call.
- Payment confirmations are taken only from the platform, never from screenshots.
- Deposit deductions will come with receipts.

**Electronic acceptance**

1. The tenant opens the agreement from an SMS link or the app.
2. They scroll through it; the accept checkbox only enables at the end.
3. They tick "I have read and accept" and enter a one-time code sent by SMS.
4. The platform stores the signing record: the document's fingerprint (SHA-256), version, time, phone number, IP address and device.
5. The signed PDF carries a signature page with that record, and is sent to the tenant and the owner.

Paper is still supported. The manager prints, the tenant signs by hand, and the manager uploads a scan, which is linked to the same agreement version.

The templates need review by a Kenyan advocate before go-live. Checkbox plus SMS code is strong evidence but is not a certified advanced electronic signature, so a lawyer should confirm it is good enough for residential tenancies.

## Data model

Every table carries an `account_id`, and row-level security keeps each owner's data apart.

| Entity | Key fields | Links |
| --- | --- | --- |
| Account | name, brand, domain, sender name, plan, status | has Properties, Users, PaybillConfig |
| PaybillConfig | shortcode, business name, Daraja keys (encrypted), verified\_at | belongs to Account |
| User | name, phone, email, role, 2FA | belongs to Account; scoped to Properties |
| Property | name, location, type, manager, calendar | has Units |
| AcademicTerm | name, start, end, institution | belongs to Property |
| Unit | code, nickname, type, max occupants, water meter, KPLC meter, status, condition score | belongs to Property; has Leases, Readings, Tickets |
| ChargePlan / RentVersion | rent, water rate, garbage, extras, effective\_from | belongs to Unit |
| Tenant | names, phone, ID, institution, guardian, next of kin, consent | has Leases |
| Lead | source, stage, preferred unit or term, hold expiry | becomes a Tenant |
| Lease | unit, tenants, type, start, end, due day, deposit, status | has Invoices, Agreement |
| Invoice / Charge | period, type (rent, water, garbage, other), amount, due | belongs to Lease |
| Payment | M-Pesa receipt, amount, payer phone, channel, confirmed\_at (never edited) | allocated to Charges |
| Allocation | payment, charge, amount | links Payment and Charge |
| Deposit / DepositEntry | paid, deducted, refunded, reason, receipt | belongs to Lease |
| MeterReading | unit, type, value, photo, read\_at, by | feeds water Charges |
| Inspection / InspectionItem | type, scores, photos, notes | belongs to Unit and Lease |
| Ticket / Expense | category, quote, approval, fundi, cost, photos, receipts, bill-to | belongs to Unit or Property |
| Agreement | template version, PDF, hash, signing record | belongs to Lease |
| Approval | type, subject, requested by, decision, comment | any entity |
| Message | channel, template, recipient, status | belongs to Tenant |
| AuditLog | actor, action, before, after, time | everything |

## Non-functional requirements, compliance and tech stack

The platform must run well on a KSh 8,000 Android phone over 3G, and keep each owner's tenant data apart and protected under Kenya's Data Protection Act.

**Non-functional requirements**

| Area | Requirement |
| --- | --- |
| Performance | First load under 3 s on 3G; dashboard pages under 1.5 s; works on Android 8+ with 2 GB RAM |
| Offline | Installable web app; readings, inspections, tickets and cash entries queue offline and sync later, with conflict warnings |
| Availability | 99.5% monthly; payment callbacks are processed exactly once, even if Safaricom resends them |
| Security | Isolation between owner accounts (row-level security), two-factor sign-in for owner and co-owner, encrypted secrets and ID images, signed links that expire, rate limits on sign-in codes |
| Audit | Every financial and status change logged; confirmed payments can't be changed, and corrections are made by reversal entries |
| Language | English and Kiswahili interface and messages |
| Accessibility | Large tap targets, high contrast, works with screen font scaling |
| Backups | Daily, kept 30 days; test restore each quarter |

**Compliance built in**

- **Data protection (Data Protection Act 2019).** NeuraFlow registers as a data processor, and each owner as a data controller. The platform provides a consent text, a privacy notice for each owner brand, retention rules (ID images deleted 12 months after the tenancy ends, unless there is a dispute), handling of requests to see or erase data, and a breach log.
- **KRA.** A monthly residential rental income tax estimate (7.5% of gross rent for owners in the KES 288,000–15M a year band) with a filing reminder for the 20th. Exports match eRITS filing and eTIMS. A non-resident owner flag switches the estimate to the 30% rate. Estimates only; the owner's accountant files.
- **Tenancy law.** Escalation stops at notices and a case file. There are no lockout or utility controls, and deductions come with receipts.
- **SMS.** Sender names are registered through the provider. Marketing messages are opt-in, and transactional messages are kept separate.

**Suggested tech stack**

| Layer | Choice | Why |
| --- | --- | --- |
| Front end | Next.js (React) as an installable web app, Tailwind; theme drawn from each account's brand tokens | One codebase for all three interfaces and every brand |
| Back end and database | Supabase (Postgres, Auth, Storage, Edge Functions) or Node with Postgres | Row-level security is built in; phone sign-in by SMS code |
| Payments | Safaricom Daraja per owner: STK Push, C2B register with validation and confirmation, B2C for refunds, Transaction Status for matching | Money goes straight to each owner's paybill |
| Messaging | Africa's Talking or Advanta for SMS; WhatsApp Cloud API for templates | Kenyan sender names, low cost |
| Documents | Server-side PDF generation from HTML templates; SHA-256 hash of each signed agreement | Printable, tamper-evident |
| Hosting | Vercel or Netlify for the front end, Supabase cloud; custom domains per owner | Fast to ship; automatic SSL |
| Mobile app (phase 3) | React Native or Capacitor wrapping the web app | Reuses the same code |

## Roadmap, risks and open items

The roadmap below sets three phases over about 20 weeks; each phase has a gate it must pass before the next one starts.

&#91;embedded content: roadmap · 3 phases, 3 gates, about 20 weeks\]

Phase 1 alone replaces the Word rent book, so the pilot owner sees value by week 8, before tenants change how they pay.

**Acceptance criteria**

| Phase | Gate passes when |
| --- | --- |
| 1 – Back office (weeks 1–8) | The pilot's units and opening balances are imported, and every tenant has confirmed their balance. A KSh 10 STK test reaches the owner's paybill and posts to the right ledger within 10 seconds. A payment with a wrong account reference is rejected. The agreement prints with the tenant's name. A month of water readings produces correct bills. |
| 2 – Tenant portal (weeks 9–14) | 50% of pilot tenants have paid through the portal. The Verify tool correctly flags a fake paybill. Ten agreements are signed electronically, with signing records. A move-out refund is completed end to end. |
| 3 – White-label and app (weeks 15–20) | A second owner is onboarded on their own brand and domain in under 1 day, with no code changes. The Android app is in the Play Store. Tax exports are checked by an accountant. |

**Risks**

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Daraja go-live takes weeks for each owner | Delays onboarding | Start the application on day 1; meanwhile record payments through C2B confirmations, without prompts |
| Owner paybill is in a manager's or relative's name | Undercuts the anti-scam promise | Onboarding checks the registered business name; warn the owner and record it |
| Tenants keep paying the old way | Manual entries | Payments to the old paybill are still captured if it is the same shortcode; print the account format on every invoice |
| Opening balances disputed | Loss of trust | Each tenant confirms their balance in a 14-day window, then the owner approves |
| E-signature challenged | Weak enforcement | Lawyer review; keep the paper option |
| Managers resist being made transparent | Low adoption | Make their work easier (route lists, fewer calls); owner sponsorship |

**Open items**

- [ ] The water rate per unit and any minimum charge at the pilot property
- [ ] Does the owner prefer water on student term leases billed monthly or settled at move-out?
- [ ] Agreement text: draft it, then have a Kenyan advocate review it
- [ ] Product name and domain (KodiSalama is a working name)
- [ ] Pricing tiers to test with the pilot owner
- [ ] Is the owner resident in Kenya? This sets the tax mode.

This PRD is not legal or tax advice. Have an advocate review the templates and escalation steps, and an accountant confirm the tax settings.
