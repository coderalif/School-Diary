# API Specification — School Diary (v1)

All domain APIs live under `/api/v1/*` with standardized JSON responses:
- **Success:** `{ success: true, data: T }`
- **Error:** `{ success: false, error: { code, message, details? } }` (`400` Validation, `401` Auth/Signature, `403` RBAC/Tenant/Ownership, `404` Not Found, `409` Conflict/Duplicate, `413` >1MB Payload, `429` Rate Limit/Quota)

---

## 1. Health & Uploads
- `GET /api/health` — Cached (`s-maxage=300`) service health check.
- `POST /api/v1/uploads/sign` — Issues SHA-1 signed Cloudinary upload parameters (`SCHOOL_ADMIN` only, MIME & 2MB validation).

## 2. Authentication & Session (`/api/v1/auth/*`)
- `POST /api/v1/auth/login` — Email or normalized `+880` phone + password login, persistent MongoDB TTL rate limiting, HTTP-only signed session cookie.
- `POST /api/v1/auth/logout` — Revokes MongoDB `sessions` document and clears cookie.
- `GET /api/v1/auth/me` — Returns authenticated session summary.
- `POST /api/v1/auth/switch-school` — Switches active `schoolId` after verifying `ACTIVE` `SchoolMembership`.

## 3. School & Academics (`/api/v1/academics/*`)
- `GET/PATCH /api/v1/academics/school` — School profile (Bangla + English, `+880`).
- `GET/POST /api/v1/academics/sessions` & `POST /api/v1/academics/sessions/[id]/activate` — Transactional single-active-session toggle.
- `GET/POST /api/v1/academics/shifts` & `DELETE /api/v1/academics/shifts/[id]`
- `GET/POST /api/v1/academics/classes` & `DELETE /api/v1/academics/classes/[id]`
- `GET/POST /api/v1/academics/sections` & `DELETE /api/v1/academics/sections/[id]`
- `GET/POST /api/v1/academics/subjects` & `DELETE /api/v1/academics/subjects/[id]`
- `GET/POST /api/v1/academics/holidays` & `DELETE /api/v1/academics/holidays/[id]`
- `GET/POST /api/v1/academics/routines` & `DELETE /api/v1/academics/routines/[id]` — Teacher/Room/Section overlap conflict detection (`409`).

## 4. People (`/api/v1/people/*`)
- `GET/POST /api/v1/people/students` — Search, filter, paginate; atomic Student + Enrollment + optional Guardian creation.
- `GET/PATCH /api/v1/people/students/[id]` & `POST /api/v1/people/students/[id]/promote` — Ownership-checked reads & non-destructive session promotion.
- `GET/POST /api/v1/people/guardians`, `GET/POST /api/v1/people/teachers`, `POST /api/v1/people/teachers/assignments`, `GET/POST /api/v1/people/staff`.

## 5. Attendance, Diary, Exams, Billing, Notices & Dashboard
- `GET/POST /api/v1/attendance` — Idempotent class attendance grid (`Asia/Dhaka` `dateKey`).
- `GET/POST /api/v1/diary` & `DELETE /api/v1/diary/[id]` — Daily classwork/homework entries.
- `GET/POST /api/v1/exams`, `POST /api/v1/exams/[id]/publish`, `POST /api/v1/exams/marks`, `GET /api/v1/exams/report-card` — Configurable grading, publish lock, GPA & report cards.
- `GET/POST /api/v1/billing/fee-structures`, `GET/POST /api/v1/billing/invoices`, `GET/POST /api/v1/billing/payments`, `POST /api/v1/billing/payments/[id]/approve`, `POST /api/v1/billing/webhook` — Integer-paisa ledger, manual approval, HMAC + 5-min timestamp replay + idempotent webhook.
- `GET/POST /api/v1/notices` & `DELETE /api/v1/notices/[id]` — Role/class notices with `QUEUED`/`SENT`/`FAILED` adapter status.
- `GET /api/v1/dashboard/overview` — Live role-scoped KPI metrics.

## 6. EJP-14 Bounded AI Agents (`/api/v1/agents/*`)
- `POST /api/v1/agents/classroom-brief` — Core 1: Teacher/Admin classroom attendance & diary summary (`E1..En` evidence, zero student PII).
- `POST /api/v1/agents/study-planner` — Core 2: Student/Parent deadline-sorted weekly study plan (`E1..En` evidence, strict ownership check).
