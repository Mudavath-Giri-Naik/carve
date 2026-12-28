# CARVE

Local workplace demo built with Next.js App Router, React, strict TypeScript, Tailwind and shadcn/ui. Use Node 24 and npm. From this folder run

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use `npm run build` then `npm start` for production. No environment variables or credentials are required. The Microsoft button only resolves a fictional email. No business services, microphone, AI service or messaging provider are connected.

## Hosting and storage

Deploy this folder as a Next.js application with the included npm lockfile and the default Next.js build settings. The demo dataset ships with the client bundle. No database, account, seed command, API keys or Vercel storage integration is needed. A new browser starts with the same fictional directory and date-relative examples. Edits are private to that browser and origin, so a preview URL and a production domain do not share changes.

IndexedDB normally persists changes. If it is blocked, times out or refuses a write, the app keeps a working copy in memory. Navigation and identity switches keep that copy in the same page session. A hard refresh can discard those edits. A tab without session storage also requires signing in again after a reload. Invalid snapshots fall back to the bundled seed.

The sign-in page follows the device appearance. Workspace Settings → Appearance lets each user select System, Light or Dark. The header theme button also works on phones. The attendance clock uses India time and elapsed time is calculated from recorded timestamps.

For a production smoke test, run `npm run build` and `npm start -- -p 3100`. In another PowerShell terminal run `$env:CARVE_URL='http://localhost:3100'; npx playwright test tests/employee.spec.ts`.

## Demo walkthrough

Open the CARVE workspace switcher in the sidebar and choose **Preview role** to explore each dashboard. Manager represents Project Manager. All previews share the same demo records. See [the implementation tracker](CARVE_IMPLEMENTATION_TRACKER.md) for assumptions and browser coverage.


1. Sign in as Priya. Check in, open My Zone, choose Today and save two time rows. Change one and reload. Return to the dashboard to check out.
2. In the sidebar profile menu choose **Switch demo user** and select Ananya Rao. Filter All Employees by Priya, open Details, export the list and review the requests in Approvals.
3. Switch to Meera and approve Priya's family visit. Return to Priya to inspect notifications and Leaves. Pending and approved days reserve the balance once.
4. As Dev, submit Priya's evaluation. Use the header view selector to enter Dev's Employee view. Switching identities and returning to Dev restores Team Lead.
5. As Kavya Das, open Projects and report a bug on a completed task. Create a fix once, then verify or reopen. As Vikram assign a follow-up on Atlas and switch to Meera to see it in her queue.
6. As Ishan, give Neha Roy Team Lead and make it her default, then edit Atlas Delivery to change its lead. Team forms take comma-separated IDs such as C1001, C1007, C1008 and P1. Remove a person's leadership assignments before revoking the role.

Settings → **Simulate failed save** fails one write. Retry the same action. **Reset demo data** asks for confirmation and clears the shared IndexedDB snapshot. Sign out clears this tab's session but preserves changes. A new browser profile has an independent demo.

## Role and scope matrix

| View | Operational scope | Main actions |
| --- | --- | --- |
| Employee · Priya Raman | Self and assigned project aggregates | Time, requests, actions, own tasks, rating and credit |
| Developer · Arjun Bose | Assigned sprint work | Update tasks and submit fixes for verification |
| QA Engineer · Kavya Das | Assigned projects | Test deliveries, raise defects and verify fixes |
| Resource Manager · C1013 | Staffing and capacity | Review the bench and schedule assignments |
| Delivery Manager · C1014 | Delivery portfolio | Monitor milestones, risks and effort |
| Finance Manager · C1015 | Billing and payroll | Revise monthly fees and compensation |
| Vice President · C1016 | Department | Inspect performance, credit and workforce trends |
| Team Lead · Dev Shah | Led teams | Goals, work assignment, review and ratings |
| Manager · Meera Nair | Managed teams and clients | Leave and WFH decisions, staffing and follow-ups |
| HR · Ananya Rao | Company directory and people operations | Corrections, escalations, holidays, kit and reports |
| CEO · Vikram Bhat | Company portfolio | Revenue, risk, capacity and manager follow-ups |
| Admin · Ishan Sen | Organization and grants | Users, teams, reference lists, allocations and audit |

All roles have personal pages. Admin grants do not expose another employee's pay or private feedback. QA comes from project tester IDs. The switcher deliberately exposes fictional identities. Browser filtering is demo behavior only. A production server must independently authenticate and authorize every read, write and export.

## Demo assumptions

- Dates are ISO calendar days in India. The fiscal year runs April through March. Seed data is deterministic for a supplied day. Change the day passed to `seed` to freeze fixtures. Shared data is retained from the first write until reset.
- Monday through Friday are scheduled except listed holidays and approved full-day leave. Missing counts exclude today and future days. One attendance session per day is supported. Time entries use integer minutes. Weekly summaries group seven days from the first of the month.
- Leave requires working start and end dates, a reason and no overlapping pending or approved requests. Half days use one date. Weekends and holidays inside the interval are free. WFH uses no leave. Fixed demo allowances reserve pending requests and do not model statutory entitlement, accrual or carry-over.
- The HR report models the large anonymous workforce using 60 days of deterministic attendance history, explicit check-ins and approved requests. Headcount and devices are live assignment counts. KPI is twice the average resource score in the period. HR equipment is a proxy for use. Compensation, masked profile details and agenda examples are illustrative.
- Revenue is stored in USD cents. Project billing is recurring from its start month. Personal credit uses the full percentage for any month touched. Staffing replaces that person's project allocation and warns for potentially concurrent totals above 100%. Health uses completed goals and planned hours weighted 60/40, minus five points per unresolved defect by default. Settings changes the penalty.

## Development

- Run `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build`. With the local app running and Chrome installed, run `npm run e2e`. Playwright uses isolated browser contexts and writes screenshots to `screens/`.
- Add a dashboard widget in `features/dashboards.tsx` or its role component. Derive figures from scoped records with `useWork`, reuse Panel or Metrics and link to the same filtered detail dataset. Add a calculation test and browser assertion.
- Add a role to `domain/model.ts`, extend scope and module access in `components/shared/shell.tsx`, register the view in Dashboard and add a seed and negative access test. The catch-all route handles the role slug.
- `data/repo.ts` is the dependency boundary. Replace the mock identity function with an authenticated provider and move the snapshot repository to a server-backed adapter. `data/contracts.ts` sketches narrower endpoints. Split the current shared query into those feature queries, pass cancellation signals, include scope, pagination and filters in keys and invalidate dependent data after writes. Never trust a client-supplied role or email.

## Current limitations

The app is a frontend prototype. It uses a single shared snapshot query and local feature selectors. Some settings only persist preferences, including language, timezone, first weekday, simulated alerts and voice options. Assistant responses are rule-based. Team setup uses ID lists, audit summaries are abbreviated, and some directory and device views cap visible matches. Reference lists support adding records but lack complete editing. Historical staffing, payroll, probation, individual exceptions and policy eligibility are simplified. Some screens support fewer filters and drill-downs than the brief. Demo reset and destructive confirmations use shadcn dialogs. See CHECKLIST.md for remaining verification.

