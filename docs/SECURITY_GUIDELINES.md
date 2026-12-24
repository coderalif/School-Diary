# Security & Privacy Guidelines — School Diary

School Diary handles sensitive student, guardian, staff, and financial records. Security is enforced at every layer following OWASP ASVS principles.

---

## 1. Authentication & Session Security
- **Password Hashing:** `bcryptjs` with salt rounds ≥ 12. Never store or log plaintext passwords.
- **Sessions:** Signed, HTTP-only, `Secure` (in production), `SameSite=Lax` cookies.
- **Rate Limiting:** Strict rate limiting on `/api/auth/login` and `/api/auth/forgot-password` to mitigate brute-force attacks.
- **Account Status:** Deactivated users (`isActive: false`) are blocked at both login and session verification.

## 2. Authorization & Data Isolation
- **Server-Side RBAC:** Every Route Handler checks `session.user.role` against `src/lib/permissions/`.
- **School Isolation (`schoolId`):** All database queries for non-`super_admin` users enforce `schoolId: session.user.schoolId`.
- **Parent-Child Isolation:** Parents can only query/mutate data for `studentId` values explicitly linked in their `guardians.studentIds` array.
- **Financial & Academic Integrity:** Never trust client-supplied prices, invoice totals, payment statuses, or grades. Always compute/verify totals and grading rules on the server.

## 3. Input Validation, XSS & File Uploads
- **Zod Validation:** Every API endpoint validates `body`, `params`, and `query` with Zod before touching the database.
- **No Raw HTML Injection:** React escapes output by default; never use `dangerouslySetInnerHTML`.
- **File Uploads (Cloudinary):** Validate MIME types (e.g., `image/jpeg`, `image/png`, `application/pdf`) and max file size (`5MB`) on the server before issuing signed upload URLs.
- **Secrets & Environment:** `.env` is gitignored; only `.env.example` is committed. Never expose `MONGODB_URI`, `AUTH_SECRET`, or `CLOUDINARY_API_SECRET` to client bundles.

## 4. Audit Logging
- Log critical actions (`USER_ROLE_CHANGED`, `STUDENT_ADMITTED`, `MARKS_UPDATED`, `RESULT_PUBLISHED`, `PAYMENT_RECORDED`, `RECORD_DELETED`) in `auditLogs` with `actorUserId`, `schoolId`, `resource`, `resourceId`, `ipAddress`, and timestamp.
