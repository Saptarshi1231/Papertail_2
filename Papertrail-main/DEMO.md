# PaperTrail — 3–5 Minute Demo Outline

1. **Problem & Introduction (0:30)**
   - Explain PaperTrail's goal: replacing spreadsheet tracking for police certificates, apostilles, and fingerprinting orders.
   - Mention the stack: Next.js App Router, strict TypeScript, SQLite, Prisma, Vitest.

2. **Operations Dashboard & Filters (0:45)**
   - Open `/orders`. Highlight the KPI summary cards and `Today: Jan 11, 2027` badge (`APP_TODAY`).
   - Show the legacy data-quality warning for `PT-1009` (imported `ON_HOLD` with `holdReason: null`).
   - Click **Late** and **At risk** filters to show SLA visibility.

3. **Workflow Transition (0:45)**
   - Click **Advance** on an active order (e.g., `PT-1002` or `PT-1003`).
   - Enter a staff name, confirm, and mention server-side validation inside `prisma.$transaction()`.

4. **Hold & Resume (0:45)**
   - Put an active order on hold with a required reason (note that empty reasons are rejected on both client and server).
   - Resume the order and show it returns to its saved `heldFrom` stage with `holdReason` cleared.

5. **Audit History (0:30)**
   - Open `/orders/[reference]` to show the stage stepper, operational metadata, and immutable chronological history timeline.

6. **Customer Status Portal (0:45)**
   - Open `/customer-status`.
   - Look up `PT-1003` with `  MEI.TANAKA@EXAMPLE.COM ` to demonstrate email normalization.
   - Look up `PT-1004` (on hold) to show no internal hold reason or staff name is exposed.
   - Try a wrong email to show the generic privacy-preserving error.

7. **Today's Priority Queue (0:45)**
   - Return to `/orders` and point to the top-10 queue.
   - Explain why the #1 order ranked first and why `PT-1009` recommends **Resolve hold**.

8. **Code Highlight (0:30)**
   - Briefly show `lib/dates.ts` (UTC date-only working days) or `lib/order-priority.ts` (deterministic scoring & tie-breakers) and mention the passing Vitest suite (`npm test`).
