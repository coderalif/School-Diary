# School Diary — Bangladesh School Management & Digital Diary SaaS

Clean, multi-tenant **School Management & Digital Student Diary** platform built for Bangladeshi schools with Next.js App Router, TypeScript, Tailwind CSS, Zod, and MongoDB Atlas (Mongoose), extended with bounded **EJP-14 AI Agents** and **Proxy Bot Shield** hardening.

---

## 1. Architecture & Folder Map

```text
school-diary/
├── docs/                           # SRS, Architecture, DB Schema, RBAC, API & Deployment docs
├── public/robots.txt               # Disallows crawler access to /api/ and role portals
├── scripts/seed.ts                 # Seeds 2 isolated schools with overlapping IDs/roll numbers
├── tests/                          # 18 suites / 47 automated tests (node --test)
└── src/
    ├── proxy.ts                    # Next.js 16 Proxy: scanner/bot block, 1MB cap, IP rate limit, auth gate
    ├── app/
    │   ├── (auth)/login/           # Login UI
    │   ├── (dashboard)/            # Role-protected portals (super-admin, admin, teacher, accountant, parent, student)
    │   └── api/
    │       ├── health/             # CDN-cached health check
    │       └── v1/                 # Thin REST handlers (auth, academics, people, attendance, diary, exams, billing, notices, dashboard, agents, uploads)
    ├── components/
    │   ├── ui/                     # Accessible primitives (44px mobile touch targets, DataTable, Dialog, Toast, States)
    │   └── layout/                 # DashboardShell, PageHeader, RoleShellGuard, ThemeProvider
    ├── features/                   # Role & domain client workspaces (including EJP-14 AI panels)
    ├── lib/
    │   ├── config/bd.ts            # Single source of truth: Asia/Dhaka, DD/MM/YYYY, BDT integer paisa, +880
    │   ├── db/mongoose.ts          # Cached MongoDB connection + withTransaction()
    │   ├── security/bot-shield.ts  # Scanner path/UA detection & per-IP rate limiter
    │   └── http.ts                 # Safe API error mapper (400/401/403/409/429/500)
    └── modules/                    # Modular monolith domains (identity, academics, people, attendance, diary, exams, billing, notices, dashboard, ai)
```

---

## 2. Active Roles & Demo Login Credentials

Run `node --experimental-strip-types scripts/seed.ts` to populate **2 isolated schools** (both using password **`DemoPass#2026`**):

| Role | Email | School / Scope | Portal Route |
| :--- | :--- | :--- | :--- |
| `SUPER_ADMIN` | `superadmin@schooldiary.edu.bd` | Platform-wide oversight | `/super-admin` |
| `SCHOOL_ADMIN` | `admin@dhakaideal.edu.bd` | Dhaka Ideal Model School (`DIMS-01`) | `/admin` |
| `TEACHER` | `teacher@dhakaideal.edu.bd` | Dhaka Ideal Model School (Assigned Class 6-A) | `/teacher` |
| `ACCOUNTANT` | `accountant@dhakaideal.edu.bd` | Dhaka Ideal Model School (BDT Ledger & Approvals) | `/accountant` |
| `PARENT` | `parent@dhakaideal.edu.bd` | Dhaka Ideal Model School (Linked Child `STU-001` only) | `/parent` |
| `STUDENT` | `student@dhakaideal.edu.bd` | Dhaka Ideal Model School (`STU-001`, Roll 1) | `/student` |
| `SCHOOL_ADMIN` | `admin@ctgport.edu.bd` | Chattogram Port Academy (`CPA-02` — Tenant 2) | `/admin` |
| `STUDENT` | `student@ctgport.edu.bd` | Chattogram Port Academy (`STU-001`, Roll 1 — Isolated) | `/student` |

---

## 3. Bounded AI Agents (EJP-14)

- **Core 1 — Teacher Diary & Classroom Brief (`/api/v1/agents/classroom-brief`):** Available on `/teacher` and `/admin`. Reads aggregate attendance counts, diary topics, and missing subject entries for an assigned class/section (zero student PII sent to external providers) and generates a reviewable brief with `E1..En` evidence links.
- **Core 2 — Study Planner & Parent Progress (`/api/v1/agents/study-planner`):** Available on `/student` and `/parent`. Enforces strict student/guardian ownership, supports multi-child selection for parents, sorts assignments by deadline, and summarizes attendance and published exam progress.
- **Unified Role-Aware Operating Assistant — Schoora AI (`/api/v1/agents/assistant` & `/assistant`):** Available across every authenticated workspace via the floating **Ask Schoora AI** drawer or full `/assistant` workspace. Understands English, বাংলা, and Banglish queries, queries only role-authorized school records, supports bilingual voice dictation (`SpeechRecognition`) and playback (`speechSynthesis`), and hands off Notice/Diary drafts for explicit human confirmation before publishing.
- **Safety & Fallback:** Allowlisted providers (`openrouter/free`, `groq`, `nvidia`, `gemini`, `ollama`), `8s` timeout, `750` max tokens, persistent MongoDB daily quotas (`AI_PER_USER_DAILY_LIMIT`, `AI_GLOBAL_DAILY_LIMIT`), and labeled deterministic fallback when `AI_AGENTS_ENABLED=false` or a provider fails.
- **Known Limitations:** Low-volume prototype using seeded synthetic demo data; external SMS/Push gateway is optional (in-app notices work without it); voice input relies on browser `SpeechRecognition` (Chrome/Edge) and requires user microphone permission.

---

## 4. Required Environment Variables (`.env.local`)

| Key | Required | Purpose |
| :--- | :---: | :--- |
| `MONGODB_URI` | Yes | MongoDB Atlas replica-set URI |
| `SESSION_SECRET` | Yes | Random 32+ char secret for HMAC-signed `HttpOnly` session cookies |
| `PAYMENT_WEBHOOK_SECRET` | For Webhooks | HMAC-SHA256 secret for payment gateway verification & replay checks |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For Uploads | Signed school logo & attachment uploads |
| `AI_AGENTS_ENABLED`, `AI_PROVIDER`, `OPENROUTER_API_KEY` | For Live AI | Enable live EJP-14 agents (`false` runs deterministic fallback) |
| `AI_PER_USER_DAILY_LIMIT`, `AI_GLOBAL_DAILY_LIMIT` | Optional | Daily MongoDB AI quota limits (defaults `40` / `300`) |
| `SMS_GATEWAY_API_KEY` | Optional | External SMS adapter key (in-app notices work without it) |
| `NEXT_PUBLIC_APP_URL` | No | Public deployment URL (defaults `http://localhost:3000`) |

---

## 5. Local Run & Verification

```bash
npm install
node --experimental-strip-types scripts/seed.ts
npm run dev
```

```bash
npm test          # node --test tests/*.test.ts (47 tests across 18 suites)
npm run lint      # ESLint
npm run typecheck # tsc --noEmit
npm run build     # Next.js 16 production build
```
