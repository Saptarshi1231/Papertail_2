# PaperTrail — Order Tracking System

PaperTrail is a full-stack internal operations dashboard and customer-facing status portal for tracking official document orders (police certificates, apostilles, and fingerprinting documents).

## Technology Stack

- **Framework:** Next.js 15 (App Router + Route Handlers)
- **Language:** TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Database:** SQLite
- **ORM:** Prisma 6
- **Testing:** Vitest
- **Styling:** Tailwind CSS v4

## Quick Setup (3 Commands)

```bash
npm install
npm run setup
npm run dev
```

Open `http://localhost:3000` (redirects to `/orders`).

- `npm run setup` creates `.env` from `.env.example` if it is missing, generates the Prisma client, pushes the SQLite schema, seeds the sample orders idempotently, and runs the automated Vitest suite.
- `npm test` runs the Vitest suite independently.
- `npm run typecheck` runs `tsc --noEmit`.
- `npm run build` compiles the production Next.js build.

### Environment Variables

`.env` is required but not committed to git. `npm run setup` creates it for you, or copy `.env.example` to `.env` yourself:

```env
DATABASE_URL="file:./dev.db"
APP_TODAY="2027-01-11"
```

Changing `APP_TODAY` updates the evaluation date across the entire app from one central config (`lib/config.ts`).

## Main Features

- **Operations Dashboard (`/orders`):** Protected by staff login; KPI summary cards, instant search, stage filters, late/at-risk SLA filters, full order table with inline progress indicators, and quick actions (Advance, Hold, Resume, Details).
- **Staff Authentication (`/login`, `/signup`):** Database-backed sessions using Node `crypto.scrypt` password hashing (per-user random salt + constant-time verification) and SHA-256-hashed opaque tokens stored in SQLite (`HttpOnly` cookie). Actions automatically attribute `OrderHistory.actorName` to the signed-in user.
- **Today's Priority Queue:** Deterministic top-10 recommendation table with score bars, explaining why each open order is prioritized and its suggested next action.
- **Order Detail & Audit History (`/orders/[reference]`):** Visual stage progression stepper, operational metadata, legacy hold warning banner, and immutable chronological audit timeline with actor avatars.
- **Customer Status Portal (`/customer-status`):** Public, privacy-safe status lookup using order reference and case-insensitive email matching, with a customer-friendly progress bar.

### Demo Operations Login

Seeded automatically by `npm run setup`:
- **Email:** `ops@papertrail.local`
- **Password:** `papertrail123`

You can also create your own staff account on `/signup`.

## Architecture & Design Decisions

- **Separation of concerns:** Business rules live in `lib/` (`dates.ts`, `order-rules.ts`, `order-priority.ts`, `validation.ts`, `config.ts`) and are shared between API routes, server components, and unit tests.
- **UTC date-only calculations:** Date fields (`receivedOn`, `stageSince`, `neededBy`) are stored as ISO `YYYY-MM-DD` strings and parsed strictly in UTC to avoid browser timezone bugs.
- **Atomic audit logging:** Every mutation (`PATCH /api/orders/[reference]`, `POST /hold`, `POST /resume`) runs inside `prisma.$transaction()` so an order update and its `OrderHistory` record succeed or fail together.
- **Server-side enforcement:** Stage progression rules, mandatory hold reasons, and resume restoration are always validated in API handlers regardless of frontend state.
- **Customer privacy boundary:** `POST /api/customer-status` returns an explicit public projection (`toCustomerStatus`) and uses the same generic `404` message for unknown references and mismatched emails.

## Business-Rule Assumptions

- **Working days:** Monday–Friday only; public holidays are ignored.
- **Day 1 convention:** Day 1 is the first working day strictly *after* `receivedOn` (e.g., Thursday received → Friday is Day 1).
- **Service targets:** `POLICE_CERT` = 10 working days, `APOSTILLE` = 7 working days, `FINGERPRINT` = 3 working days.
- **Late vs. At-risk:** Late means due date `< APP_TODAY` and stage `!== DELIVERED`. At-risk means due date is `APP_TODAY` or within the next 2 working days (and not late/delivered).
- **SLA clock on hold:** The SLA clock continues running while an order is `ON_HOLD`.
- **Staff authentication:** Operations pages and API routes require a valid database-backed session cookie. Every mutation automatically records the signed-in user's name in `OrderHistory`. The `/customer-status` portal remains public.

## Data-Quality Decisions

- **Email normalization:** Seeded and lookup emails are trimmed and lowercased (e.g., `PT-1003` `"Mei.Tanaka@Example.com "` → `"mei.tanaka@example.com"`).
- **Duplicate customer/service orders preserved:** `PT-1007` and `PT-1008` (both Priya Nair, `FINGERPRINT`) are intentionally kept as separate orders.
- **Legacy null hold reason:** `PT-1009` is imported as `ON_HOLD` with `holdReason: null` and flagged with a data-quality warning in the UI. All *new* hold actions require a non-empty reason.
- **Separate deadlines:** `neededBy` is kept strictly separate from the SLA `dueDate`.
- **Idempotent seeding:** `prisma/seed.ts` checks for existing references before inserting orders and their initial `IMPORTED` history entry.

## Part 2: Priority Queue Explanation

Today's Priority Queue evaluates all open (non-delivered) orders deterministically using a transparent additive score. SLA-overdue orders receive the highest weight (`+100`, plus `+15` per overdue working day up to 10 days). Past customer `neededBy` dates add `+80` plus `+10` per overdue day. Orders due today or within two working days add `+65`/`+50`/`+38` for SLA deadlines and `+55`/`+42`/`+30` for customer deadlines. Time waiting in the current stage adds a small nudge (`+2` per working day, capped at `+20`). Ties break by earliest SLA due date, earliest `neededBy` date, longest stage wait, and reference ID. Held orders remain visible with the suggested action **Resolve hold**.

**Where it may pick badly:** If an order is blocked solely on an unresponsive customer (e.g., missing passport scan), its rising SLA score could push it ahead of an actionable order waiting for submission.

**Question for the operations lead:** Should orders blocked on the customer be scored separately from orders blocked on internal processing or government agencies?

## New Technology Learned (Prisma)

> _Fill in your own notes before submitting:_
- **What I learned:** `[Describe what clicked for you about Prisma schema modeling, migrations/push, and transactions compared to Python/Django ORM.]`
- **What confused me:** `[Describe one thing that initially tripped you up and how you resolved it.]`

## AI Usage Disclosure

> _Fill in your own notes before submitting:_
- **Tools used:** `[List the AI assistant(s) used.]`
- **What I checked manually:** `[List the business rules, edge cases, API errors, or SQLite queries you verified yourself.]`
- **One suggestion I changed:** `[Describe a concrete design or code change you made after reviewing the AI's output.]`

## Known Limitations

- SQLite is suited for local development/single-node deployment; production would migrate to PostgreSQL.
- Role-based access control (admin vs. viewer vs. staff) is not yet differentiated — all signed-up staff share the `STAFF` role.
- Public holidays are excluded from working-day calculations.
- No automated API integration test suite against a live test database (business rules, date math, customer privacy projection, auth crypto/validation, and priority scoring are covered by Vitest).

## Estimated Development Time

> _Fill in your actual time spent, e.g., ~6–8 hours across architecture, implementation, testing, and review._

## Demo Outline

See [DEMO.md](./DEMO.md) for a 3–5 minute video walkthrough script.
