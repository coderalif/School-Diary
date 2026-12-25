# System Architecture — School Diary

## 1. Architectural Pattern: Modular Monolith

School Diary is built as a **Next.js 16 App Router Modular Monolith** (`cacheComponents: true`). Next.js serves both the React 19 UI (Server & Client Components) and the backend REST API (`/api/v1/*` Route Handlers).

---

## 2. Actual Layer & Folder Structure

```text
src/
├── proxy.ts                    # Next.js 16 Proxy: scanner/bot shield, 1MB payload cap, IP rate limit, cookie pre-check
├── app/
│   ├── (auth)/login/           # Login page
│   ├── (dashboard)/            # Role-guarded App Router portals (RoleShellGuard + Suspense)
│   └── api/v1/                 # Thin Route Handlers delegating to src/modules/*/service.ts
├── components/
│   ├── ui/                     # Reusable UI primitives (44px mobile touch targets, DataTable, Dialog, Toast, States)
│   └── layout/                 # DashboardShell, PageHeader, RoleShellGuard, ThemeProvider, ThemeToggle
├── features/                   # Client feature workspaces (academics, people, attendance, diary, exams, billing, notices, dashboard, ai)
├── lib/
│   ├── config/bd.ts            # Centralized BD config: Asia/Dhaka, DD/MM/YYYY, BDT integer paisa, +880, bilingual names
│   ├── db/mongoose.ts          # Cached MongoDB Atlas connection + withTransaction()
│   ├── security/bot-shield.ts  # Scanner path/UA rules & per-IP rate limiting
│   ├── http.ts                 # Centralized API error mapping (400/401/403/409/413/429/500)
│   └── navigation.ts           # Role sidebar items (capped <= 8 single-word items per role)
└── modules/                    # Domain layer: Zod schemas -> Policy guards -> Services -> Mongoose repositories
    ├── identity/               # Users, SchoolMemberships, TTL Sessions, bcryptjs, persistent login rate limiter
    ├── academics/              # SchoolProfile, Sessions, Shifts, Classes, Sections, Subjects, Holidays, Routines
    ├── people/                 # Students, Enrollments, Guardians, Teachers, TeacherAssignments, Staff
    ├── attendance/             # DailyAttendance (Asia/Dhaka dateKey)
    ├── diary/                  # Daily Digital Diary & Homework
    ├── exams/                  # Configurable Grading & GPA, Exams, Publish Lock, Marks, Report Cards
    ├── billing/                # Integer-paisa FeeStructures, Invoices, Manual Approvals, Idempotent Webhooks
    ├── notices/                # Targeted Notices + NotificationAdapter (In-App / SMS boundary)
    ├── dashboard/              # Real-DB KPI aggregations per role
    └── ai/                     # EJP-14 bounded gateway, evidence validator, MongoDB quotas, Core 1 & Core 2 agents
```

---

## 3. Request Lifecycle & Security Boundary

1. **Edge / Proxy (`src/proxy.ts`):** Excludes static assets (`_next/static`, images, `robots.txt`); blocks scanner probes (`404`), blocks malicious/empty API UAs (`403`), caps `/api/v1/*` body size at `1MB` (`413`), rate-limits per IP (`429`), and redirects unauthenticated dashboard visitors to `/login`.
2. **Authentication (`requireSession()`):** Verifies HMAC-SHA256 signed `HttpOnly` cookie and active non-expired `sessions` document in MongoDB (`401` on missing/expired/revoked).
3. **Authorization & Tenant Scope (`requirePermission()`):** Checks `SchoolMembership(schoolId, role, status === "ACTIVE")` and derives `schoolId` strictly from the verified session (`403` on mismatch/inactive).
4. **Ownership Guard:** `PARENT` restricted to `linkedStudentIds`; `STUDENT` restricted to own `StudentProfile`; `TEACHER` restricted to `TeacherAssignment` classes/sections/subjects.
5. **Validation & Atomic Writes:** Zod validates all inputs; multi-document mutations (Student Admission + Enrollment, Session Activation, Manual Payment Approval, Gateway Webhook) execute inside `withTransaction()`.
