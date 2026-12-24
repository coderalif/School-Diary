# Software Requirements Specification (SRS) — School Diary

## 1. Functional Modules

### Module 01 — Authentication & User Management
- Email/password login and logout with `bcryptjs` password hashing.
- Forgot password and token-based password reset flow.
- Secure HTTP-only session cookies and role-based route protection.
- User profile management, account activation/deactivation, and login history tracking.
- Demo login credentials for all roles (clearly documented for evaluation/testing).

### Module 02 — School & Academic Management
- School profile (name in English & Bengali, address with Division/District/Upazila, contact `+880`, logo).
- Configurable Academic Years (active/archived status without losing historical records).
- Configurable Classes (e.g., Class 1–10 or custom), Sections, and Subjects.
- Class Teacher assignment and Classroom management.
- School Calendar and configurable Holidays (government + school-specific).

### Module 03 — Student Management
- Student admission with unique `admissionNumber` and `studentId`.
- Personal details: English & Bengali name, DOB (`DD/MM/YYYY`), gender, optional blood group, photo (Cloudinary), address.
- Guardian linking: supports **multiple guardians per student** and **multiple children per parent**.
- Class & Section enrollment history, promotion, transfer, and withdrawal.

### Module 04 — Teacher & Staff Management
- Teacher registration with unique `employeeId`, qualification, assigned subjects, and assigned classes.
- Teacher attendance and staff records with employment status.
- **Leave Management (Teachers & Students):**
  - Students/Parents can submit leave applications with reason and date range.
  - Teachers/Admins can review, approve, or reject leave applications.
  - Teachers can also submit leave requests for Admin/Principal approval.

### Module 05 — Attendance Management
- Daily class-wise student attendance (`Present`, `Absent`, `Late`, `Leave`).
- Teacher attendance tracking.
- **Duplicate Prevention:** Unique compound constraint on `(schoolId, studentId, date, session)` prevents duplicate attendance entries.
- Monthly attendance reports, history, and parent notifications on absence.

### Module 06 — Digital Diary, Homework & Study Planner
- **Daily Digital Diary (Teacher):** Publish daily classwork, lesson notes, and homework per class/section/subject with deadlines and optional study material attachments.
- **Assignments & Submissions (Student):** View daily diary/homework, submit assignment responses/files, view submission history and teacher feedback.
- **Study Planner (Student):** Personal study schedule, task checklist, and exam preparation planner linked to upcoming homework and exam dates.
- **Parent Monitoring:** View linked child's daily diary, pending assignments, and completed assignments.

### Module 07 — Examination & Result Management
- Configurable Exam Creation and Exam Schedules.
- Subject-wise marks entry with configurable maximum marks and pass marks.
- **Configurable Grading Policy:** Admins define grade scales (e.g., A+, A, A-, B, C, D, F) and GPA rules in the database—never hardcoded.
- Automated GPA calculation, Report Cards, Merit Lists, and controlled Result Publication.

### Module 08 — Extra-Curricular Activities (Activity Coordinator)
- Activity/Club management (sports, debate, science club, cultural events).
- Event scheduling, student participation/enrollment, and achievement/badge recording.
- Visible in Student and Parent portals.

### Module 09 — Fees & Payment Management
- Configurable Fee Structures (Admission, Monthly Tuition, Exam, Transport, Custom) in BDT (`৳`).
- Invoice generation (separate `invoices` and `payments` collections).
- Manual payment recording (Cash, Bank Transfer, MFS like bKash/Nagad record) with server-side amount verification.
- Discounts/scholarships, outstanding dues tracking, receipts, and financial audit logs.

### Module 10 — Notice & Communication
- School-wide notices, class-specific notices, and teacher announcements.
- In-app notifications for parents, students, and staff with read/unread status and history.
- Clean abstraction layer to support future Email/SMS providers.

### Module 11 — Class Routine & Timetable
- Weekly routine with periods, break times, subjects, teachers, and classrooms.
- **Conflict Detection:** Prevents assigning one teacher or one classroom to two overlapping classes at the same time.

### Module 12 — Library Management
- Book catalog with categories, ISBN, and copy availability.
- Book issue, return, due dates, late fine calculation (BDT), and student library history.

### Module 13 — Reports & Analytics
- Role-appropriate dashboards powered by real MongoDB aggregations (no fabricated stats).
- Attendance, academic performance, fee collection, dues, admission, and library reports.
- PDF and Excel/CSV export capabilities.

---

## 2. Non-Functional Requirements
- **Security:** OWASP ASVS-aligned server-side RBAC, Zod input validation, rate limiting on auth endpoints, XSS/CSRF protection, and strict `schoolId` isolation.
- **Accessibility & UX:** WCAG 2.2 AA target, keyboard navigation, responsive mobile/tablet/desktop layouts, light and dark themes.
- **Maintainability:** Clean TypeScript (no unjustified `any`), modular `features/` and `services/` layers, learning-friendly comments explaining non-obvious logic.
