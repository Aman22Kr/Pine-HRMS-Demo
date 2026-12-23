# Pine HRMS

A static, multi-page Human Resource Management System (HRMS) built with **Vite**, **React**, **Tailwind CSS**, **React Router (`HashRouter`)**, **Recharts**, and **Framer Motion**, inspired by the layout and information architecture of the accessible Horilla HR 2.6.2 demo (`https://hr.demo.horilla.com/dashboard/`) and rebranded for **Pine HRMS**.

## Demo Login

- **Username:** `admin`
- **Password:** `admin`

> **Important:** Pine HRMS has **no backend**. Sign-in is a client-side demo check that stores only a non-sensitive session descriptor in `localStorage`. Passwords are never saved to `localStorage`, and no server authentication occurs.

## Features & Pages

- **Executive Dashboard (`/dashboard`)** — Date-range presets, custom date pickers, KPI summary cards, Department Headcount donut chart, Leave Trends line chart, Gender Distribution donut chart, Leave Type Breakdown bar chart, Attendance Daily Overview, Recruitment Pipeline Trend, Hire vs Turnover chart, Open Tickets by Priority, Overdue Tickets list, Announcements (+ create & delete), Birthdays & Anniversaries, Pending Approvals, and a Customize Dashboard modal.
- **My Dashboard (`/my-dashboard`)** — Live Check-In / Check-Out timer, leave balances, active tasks, and upcoming holidays.
- **Employees (`/employees` & `/employees/:id`)** — Searchable, filterable, sortable List & Card directory, bulk selection, CSV export, Create Employee modal, and detailed employee profile pages with editing.
- **Organization Chart (`/org-chart`)** — Hierarchical reporting tree derived from manager relationships.
- **Attendance (`/attendance`)** — Daily attendance logs, validation button, manual entry modal, and Shift / Work Type approval queues.
- **Leave Management (`/leave`)** — Filterable leave requests, Approve / Reject workflow, Apply Leave modal, and Public Holidays.
- **Payroll (`/payroll`)** — Payslips generator & printable preview modal, Reimbursements approval queue, and Loans & Advances.
- **Recruitment Pipeline (`/recruitment`)** — Open job tabs with filled progress indicators, Kanban & List views, moving candidates across hiring stages, Add Candidate modal, and Create Job Opening modal.
- **Onboarding (`/onboarding`) & Offboarding (`/offboarding`)** — Interactive checklist trackers plus a blank 16:9 orientation video placeholder (external YouTube embeds intentionally omitted).
- **Surveys (`/surveys`)** — Active survey participation cards and survey creation.
- **Performance (`/performance`)** — OKR Objectives with interactive progress sliders and 360 Feedback list.
- **Projects (`/projects`)** — Project cards, progress tracking, and interactive task status advancement.
- **Assets (`/assets`)** — Hardware inventory table, Add Asset modal, and allocation request approvals.
- **Helpdesk Tickets (`/tickets` & `/tickets/:id`)** — Priority & overdue filters, ticket creation, status updates, and persistent comment thread.
- **Reports (`/reports`)** — One-click CSV exports across Employees, Attendance, Leave, Payroll, Recruitment, and Tickets.
- **Settings (`/settings`)** — Company preferences, light/dark theme toggle, and Reset Local Demo Data control.
- **Advertisement Placeholder** — Reusable, compact placeholder slot rendered near the bottom of each page above the footer.

## Project Structure

```
.github/workflows/deploy.yml   Primary GitHub Pages deployment workflow
index.html                     HTML entry point, Pine HRMS metadata & fonts
vite.config.ts                 Vite config with base: './' for GitHub Pages
src/
  assets/images/               Bundled portrait assets (ES-imported)
  components/                  Layout shell, GlobalSearchModal, AdPlaceholder, UI primitives
  context/HRMSContext.tsx      Client-side state & localStorage persistence
  data/seedData.ts             Deterministic sample dataset
  pages/                       All routed HRMS modules & 404 page
  types/hrms.ts                Domain TypeScript interfaces
  utils/                       Pure logic helpers, unit tests, safe storage, avatars
```

## Local Development

**Prerequisites:** Node.js 20+ (Node 22 recommended) and npm.

```bash
npm ci
npm run dev
```

Run unit tests for the pure business logic:

```bash
npx --yes tsx --test src/utils/hrmsLogic.test.ts
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## Browser `localStorage` Persistence

All workspace changes (new employees, candidate stage changes, leave/asset/reimbursement approvals, announcements, tickets, theme preference, and dashboard widget visibility) are stored under namespaced `pine_hrms_*` keys in `localStorage`.

- Data is specific to **this browser and device** and does not sync across devices.
- You can restore the original sample dataset anytime via **Settings → Reset Local Demo Data**.

## Deploying to GitHub Pages (GitHub Actions)

Target GitHub user: **`Aman22kr`**.

1. Create a GitHub repository (e.g. `https://github.com/Aman22kr/pine-hrms`).
2. Push your code to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Pine HRMS"
   git branch -M main
   git remote add origin https://github.com/Aman22kr/pine-hrms.git
   git push -u origin main
   ```
3. In your GitHub repository, go to **Settings → Pages → Build and deployment**.
4. Set **Source** to **GitHub Actions**.
5. Every push to `main` (or manual dispatch in the **Actions** tab) runs `.github/workflows/deploy.yml`, which executes `npm ci`, `npm run build`, and deploys `./dist` to GitHub Pages.

Because `vite.config.ts` sets `base: './'` and routing uses `HashRouter`, assets and direct deep links work under any repository subpath without server rewrite rules.

## Limitations & Mock Scope

- No backend server, database, real authentication, or email notifications.
- `Chat with Horilla` AI widget and installation registration banner from the reference demo are intentionally omitted.
- Sample names, emails, salaries, and metrics are fictional demonstration data.
