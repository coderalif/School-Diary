# School Diary — Bangladesh School Management SaaS

Clean, multi-tenant School Management & Digital Diary platform built with Next.js App Router, TypeScript, Tailwind CSS, Zod, and MongoDB Atlas (Mongoose).

## 1. Folder Map

```text
src/
├── app/
│   ├── (auth)/login/         # Login page
│   ├── (dashboard)/          # Role-protected portals (admin, teacher, accountant, parent, student, super-admin)
│   └── api/v1/               # Thin REST Route Handlers (auth, academics, people, attendance, diary, exams, billing, notices, dashboard)
├── components/
│   ├── ui/                   # Reusable UI primitives (Button, Card, DataTable, Dialog, Toast, States)
│   └── layout/               # DashboardShell, PageHeader, RoleShellGuard, ThemeToggle
├── features/                 # Modular client workspaces per domain
├── lib/
│   ├── config/bd.ts          # Single source of truth: Asia/Dhaka, DD/MM/YYYY, BDT integer paisa, +880
│   ├── db/mongoose.ts        # Cached MongoDB connection + withTransaction()
│   └── http.ts               # Safe API error mapper (400/401/403/409/429/500)
└── modules/                  # Domain logic (identity, academics, people, attendance, diary, exams, billing, notices, dashboard)
```

## 2. Active v1 Roles

| Role | Scope & Access | Portal Route |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Platform-level school oversight | `/super-admin` |
| `SCHOOL_ADMIN` | Full school setup, people, attendance, diary, exams, publish lock, fees, notices | `/admin` |
| `TEACHER` | Assigned classes: attendance, digital diary, marks entry (pre-publish), routine, notices | `/teacher` |
| `ACCOUNTANT` | Fee structures, invoices, manual Cash/Bank-slip approval, BDT ledger (no exam marks) | `/accountant` |
| `PARENT` | Strictly linked children: attendance, diary, published results, fees, notices | `/parent` |
| `STUDENT` | Own profile, attendance, class diary, published results, routine, notices | `/student` |

## 2.5. Bounded AI Agents (EJP-14)

- **Core 1 — Teacher Diary & Classroom Brief (`/api/v1/agents/classroom-brief`):** Available on `/teacher`. Reads aggregate attendance counts, diary topics, and missing subject entries for an assigned class/section (zero student PII sent to external providers) and generates a reviewable brief with `E1..En` evidence links.
- **Core 2 — Study Planner & Parent Progress (`/api/v1/agents/study-planner`):** Available on `/student` and `/parent`. Enforces strict student/guardian ownership, sorts assignments by deadline, and summarizes attendance and published exam progress.
- **Safety & Fallback:** Uses allowlisted providers (`openrouter/free`, `groq`, `nvidia`, `gemini`, `ollama`), 8s timeout, 450 max tokens, MongoDB daily quotas (`AI_PER_USER_DAILY_LIMIT`, `AI_GLOBAL_DAILY_LIMIT`), and deterministic labeled fallback when `AI_AGENTS_ENABLED=false` or a provider fails.

## 3. Required `.env.local` Keys

| Key | Purpose |
| :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas replica-set connection string |
| `SESSION_SECRET` | Random 32+ char secret for HMAC-signed `HttpOnly` session cookies |
| `PAYMENT_WEBHOOK_SECRET` | HMAC-SHA256 secret for bKash/Nagad/SSLCommerz webhook verification |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Signed logo & attachment uploads |

## 4. Local Run & Verification

```bash
npm install
node --experimental-strip-types scripts/seed.ts   # Seeds 2 isolated schools (DemoPass#2026)
npm run dev
```

```bash
node --test tests/*.test.ts
npm run lint
npx tsc --noEmit
npm run build
```
