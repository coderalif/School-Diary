# API Specification — School Diary

All API endpoints live under `/api/*` as Next.js Route Handlers.  
**Standard Response Format:**
- Success: `{ success: true, data: T, meta?: { page, limit, total, totalPages } }`
- Error: `{ success: false, error: { code: string, message: string, details?: Record<string, string[]> } }`

---

## 1. Authentication & Account (`/api/auth/*`)
- `POST /api/auth/login` — Authenticate with email & password, set HTTP-only session cookie, log loginHistory.
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/me` — Return current authenticated user profile & role permissions.
- `POST /api/auth/forgot-password` — Generate secure reset token (rate-limited).
- `POST /api/auth/reset-password` — Verify token and update password hash.
- `PATCH /api/users/profile` — Update own profile / change password.

## 2. School & Academic Management (`/api/school/*`, `/api/academic/*`)
- `GET/PATCH /api/school/profile` — View or update school profile & Bangladesh settings.
- `GET/POST /api/academic/years` & `PATCH /api/academic/years/[id]` — Manage academic years & active year.
- `GET/POST /api/academic/classes` & `PATCH/DELETE /api/academic/classes/[id]` — Manage classes.
- `GET/POST /api/academic/sections` & `PATCH/DELETE /api/academic/sections/[id]` — Manage sections & class teachers.
- `GET/POST /api/academic/subjects` & `PATCH/DELETE /api/academic/subjects/[id]` — Manage subjects.
- `GET/POST /api/academic/holidays` & `DELETE /api/academic/holidays/[id]` — Manage school holidays.

## 3. People Management (`/api/students/*`, `/api/teachers/*`, `/api/guardians/*`)
- `GET/POST /api/students` — Paginated, searchable, class/section-filtered student list; admit new student (transactional: User + Student + Enrollment + Guardian link).
- `GET/PATCH/DELETE /api/students/[id]` — View/update/withdraw student (strictly RBAC & parent-child checked).
- `POST /api/students/promote` — Promote students to next academic year/class.
- `GET/POST /api/teachers` & `GET/PATCH /api/teachers/[id]` — Manage teachers and subject/class assignments.
- `GET /api/guardians/my-children` — Parent-only endpoint returning linked children summaries.

## 4. Attendance & Leave (`/api/attendance/*`, `/api/leaves/*`)
- `GET/POST /api/attendance` — Fetch class attendance for a date/session; bulk mark attendance (prevents duplicates).
- `GET /api/attendance/report` — Monthly attendance summary by class or student.
- `GET/POST /api/leaves` — List leave requests (scoped by role); submit student or teacher leave request.
- `PATCH /api/leaves/[id]/review` — Approve or reject leave request (Teacher/Admin/Principal).

## 5. Digital Diary, Homework & Study Planner (`/api/diary/*`, `/api/assignments/*`, `/api/study-planner/*`)
- `GET/POST /api/diary` & `PATCH/DELETE /api/diary/[id]` — Daily classwork, homework, and lesson notes.
- `GET/POST /api/assignments` & `POST /api/assignments/[id]/submit` — Assignment creation & student submission.
- `PATCH /api/submissions/[id]/grade` — Teacher grading & feedback.
- `GET/POST /api/study-planner` & `PATCH/DELETE /api/study-planner/[id]` — Student personal study planner items.

## 6. Examinations & Results (`/api/exams/*`, `/api/grading-policies/*`, `/api/marks/*`)
- `GET/POST /api/grading-policies` & `PATCH /api/grading-policies/[id]` — Configurable grading rules.
- `GET/POST /api/exams` & `PATCH /api/exams/[id]/publish` — Exam management & result publication.
- `GET/POST /api/marks` — Bulk marks entry & automatic grade/GPA calculation.
- `GET /api/results/report-card` — Generate student report card data (only published exams for Student/Parent).

## 7. Extra-Curricular, Routine, Notices, Library & Finance
- `GET/POST /api/activities` & `POST /api/activities/[id]/participate` — Extra-curricular clubs & events.
- `GET/POST /api/routines` — Weekly timetable with teacher/room conflict detection.
- `GET/POST /api/notices` & `GET/PATCH /api/notifications` — Notices and user notifications (read/unread).
- `GET/POST /api/library/books` & `POST /api/library/issues` & `PATCH /api/library/issues/[id]/return` — Library management.
- `GET/POST /api/finance/fee-structures`, `/api/finance/invoices`, `/api/finance/payments` — BDT invoicing and verified manual payment recording.
- `GET /api/reports/overview` — Role-scoped real database analytics.
- `POST /api/uploads/sign` — Generate signed Cloudinary upload parameters after validating file type/size.
