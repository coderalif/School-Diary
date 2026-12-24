# Development Roadmap — School Diary

Work proceeds strictly **phase by phase**. Each phase ends with verification (ESLint, TypeScript check, production build, and functional tests) and requires user approval before starting the next phase.

---

## Phase 0 — Research, Architecture & Documentation *(Current Phase)*
- Inspect workspace and reconcile all requirements.
- Produce SRS, System Architecture, Database Schema, RBAC Matrix, API Spec, UI/UX Guidelines, Security Guidelines, and Roadmap in `docs/`.

## Phase 1 — Project Foundation & Design System
- Initialize Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide React.
- Set up modular folder structure, `Inter` font, Indigo/Slate Light & Dark themes.
- Build reusable UI primitives (DataTable, Form controls, Dialogs, ConfirmDialog, Toasts, Empty/Loading/Error states).
- Build responsive Dashboard Shell (Sidebar, Header, Breadcrumbs, Mobile Drawer) + role shell routes + Login page UI.

## Phase 2 — Authentication, RBAC & Seed Data
- Configure MongoDB Atlas + Mongoose connection singleton.
- Implement `users`, `schools`, `loginHistory`, `auditLogs` models.
- Implement secure login, logout, forgot/reset password, session cookies, rate limiting, and centralized RBAC middleware/guards.
- Create demo seed script & documented **Demo Login Credentials for all roles**.

## Phase 3 — School & Academic Management
- School Profile (Bangladesh settings: BDT, Asia/Dhaka, Bengali names).
- Academic Years, Classes, Sections, Subjects, Classrooms, Holidays.

## Phase 4 — Student, Guardian, Teacher & Staff Management
- Student Admission (transactional User + Student + Enrollment + Guardian linking).
- Multiple guardians per student & multiple children per parent.
- Student promotion, transfer, and withdrawal.
- Teacher & Staff registration, Employee ID, and subject/class assignments.

## Phase 5 — Academic Operations (EJP Checkpoint Core)
- **Daily Digital Diary & Homework:** Teacher publishes classwork/homework/notes; Student views & submits assignments; Teacher grades with feedback.
- **Attendance Management:** Class-wise daily attendance (`Present/Absent/Late/Leave`) with strict duplicate prevention.
- **Leave Management:** Student/Parent & Teacher leave applications with Teacher/Admin approval workflow.
- **Study Planner & Class Routine:** Student personal study planner + Weekly Timetable with teacher/room conflict detection.

## Phase 6 — Examination, Results & Extra-Curricular
- Configurable Grading Policies, Exam Creation & Schedules, Marks Entry, Automated GPA/Report Cards, Merit Lists, Result Publication.
- **Extra-Curricular Activities:** Activity Coordinator dashboard, clubs/events, student participation & achievements.

## Phase 7 — Portals, Communication & Finance
- Dedicated Student & Parent portals (enforcing parent-child isolation).
- School/Class Notices, In-app Notifications (read/unread).
- **Fees & Payments (BDT):** Fee Structures, Invoices, verified Manual Payments (Cash/Bank/MFS), Receipts, Dues tracking.

## Phase 8 — Library, Reports & Analytics
- Library book catalog, issue/return, due dates, and late fines.
- Real-data Recharts analytics dashboards + PDF & Excel/CSV report exports.

## Phase 9 — Quality Assurance, Security & Deployment
- Unit & integration tests (RBAC, parent-child isolation, duplicate attendance, grade calculation).
- Security, performance, and accessibility audit.
- Production build, `README.md` finalization, GitHub push, and Vercel + MongoDB Atlas deployment guide.
