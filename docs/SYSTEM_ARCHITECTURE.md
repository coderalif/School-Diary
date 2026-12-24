# System Architecture — School Diary

## 1. Architectural Pattern: Modular Monolith

School Diary uses a **Next.js App Router Modular Monolith** architecture. Next.js serves both the React UI (Server & Client Components) and the backend REST API (Route Handlers under `src/app/api/`).

### Why Modular Monolith (instead of separate Express server)?
- Eliminates cross-origin cookie/CORS complexity and duplicate TypeScript type definitions.
- Enables direct sharing of Zod validation schemas between forms and API routes.
- Simplifies deployment to Vercel + MongoDB Atlas while keeping `services/` cleanly separated so a standalone backend can be extracted later if needed.

---

## 2. Layered Folder Structure

```text
school-diary/
├── docs/                       # Architecture, SRS, Schema, RBAC, API, Roadmap
├── public/                     # Static assets, icons, logos
├── src/
│   ├── app/
│   │   ├── (auth)/             # Login, Forgot Password, Reset Password
│   │   ├── (dashboard)/        # Role-specific dashboard routes
│   │   │   ├── super-admin/
│   │   │   ├── admin/          # School Admin
│   │   │   ├── principal/
│   │   │   ├── teacher/
│   │   │   ├── student/
│   │   │   ├── parent/
│   │   │   ├── accountant/
│   │   │   ├── receptionist/
│   │   │   ├── librarian/
│   │   │   └── coordinator/    # Activity Coordinator
│   │   └── api/                # Versioned/REST Next.js Route Handlers
│   ├── components/
│   │   ├── ui/                 # Base shadcn/ui primitives
│   │   ├── layout/             # Sidebar, Header, Breadcrumbs, ThemeToggle
│   │   ├── forms/              # Reusable form wrappers & field components
│   │   ├── tables/             # DataTable with search, filter, pagination
│   │   └── charts/             # Recharts wrappers
│   ├── features/               # Feature-specific UI components & hooks
│   ├── lib/
│   │   ├── db/                 # MongoDB connection singleton & helpers
│   │   ├── auth/               # Session config, password hashing, token helpers
│   │   ├── permissions/        # Centralized RBAC policy engine & guards
│   │   ├── validations/        # Zod schemas
│   │   └── utils/              # Date (Asia/Dhaka), BDT formatting, etc.
│   ├── models/                 # Mongoose schemas & indexes
│   ├── services/               # Pure business logic & DB operations
│   ├── types/                  # Shared TypeScript interfaces & enums
│   └── hooks/                  # Custom React hooks
├── tests/                      # Unit & integration tests
├── .env.example
└── README.md
```

---

## 3. Request Lifecycle & Security Boundary

Every API request follows this strict pipeline:
1. **Rate Limit / Middleware Check:** Auth endpoints enforce rate limiting.
2. **Authentication:** Extract and verify signed session on the server (`getServerSession` / `auth()`). Never trust client-supplied `userId`, `role`, or `schoolId`.
3. **Authorization (RBAC Guard):** Verify `hasPermission(user.role, resource, action)` via `src/lib/permissions/`.
4. **Tenant & Ownership Isolation:**
   - All queries automatically scope by `session.user.schoolId` (except `super_admin`).
   - For `parent`, queries additionally verify the requested `studentId` exists in the parent's linked `guardian -> studentIds` list.
   - For `teacher`, class/subject mutations verify teacher assignment.
5. **Input Validation:** Parse request body/query with Zod schemas; return `400 Bad Request` with structured field errors on failure.
6. **Service Layer:** Execute business logic and Mongoose operations (using MongoDB transactions for multi-document writes like Invoice + Payment or Admission + Enrollment).
7. **Audit Logging:** Record sensitive mutations (role changes, marks updates, fee payments, deletions) in `auditLogs`.

---

## 4. Multi-School SaaS Readiness
- Every school-owned collection includes a required indexed `schoolId` (`ObjectId` referencing `schools`).
- Phase 1–9 will seed and operate with a primary Bangladeshi school, while all queries and API guards remain strictly `schoolId`-scoped so onboarding additional schools later requires zero schema rewrites.
