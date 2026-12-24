# RBAC Permission Matrix — School Diary

All permissions are enforced **server-side** via a centralized policy module (`src/lib/permissions/`). Frontend navigation hides unauthorized items for UX, but every API Route Handler and Server Action verifies permissions and ownership before reading or mutating data.

---

## 1. Unified Roles (10 Roles)

1. `super_admin` — Platform-level administrator (cross-school management).
2. `school_admin` — Full management of their assigned school.
3. `principal` — Academic supervision, approvals, and school-wide reports.
4. `teacher` — Assigned classes: attendance, daily diary, homework, marks, leave review.
5. `student` — Own profile, diary, homework submissions, study planner, results, activities.
6. `parent` — **Strictly linked children only**: diary, attendance, results, leave requests, fees, notices.
7. `accountant` — Fee structures, invoices, payments, financial reports (cannot edit marks/results).
8. `receptionist` — Student admissions, registration, guardian linking, basic inquiries.
9. `librarian` — Book catalog, book issues/returns, library fines.
10. `activity_coordinator` — Extra-curricular clubs, events, student participation & achievements.

---

## 2. Module Permission Matrix

Legend: **C** = Create, **R** = Read, **U** = Update, **D** = Delete, **Own** = Self/Assigned/Linked only.

| Module / Resource | Super Admin | School Admin | Principal | Teacher | Student | Parent | Accountant | Receptionist | Librarian | Activity Coord. |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **School & Academic Setup** | CRUD | CRUD | R | R | R | R | R | R | R | R |
| **Users & Roles** | CRUD | CRUD (School) | R | — | Own (Profile) | Own (Profile) | Own | Own | Own | Own |
| **Students & Guardians** | CRUD | CRUD | R | R (Assigned) | Own | Own (Children) | R (Billing) | CRU | R (ID/Name) | R (ID/Name) |
| **Teachers & Staff** | CRUD | CRUD | CRU | Own | — | — | R (Payroll ref) | R | — | — |
| **Attendance** | R | CRUD | R | CRU (Assigned) | R (Own) | R (Children) | — | — | — | — |
| **Leave Requests** | R | CRUD | CRU (Approve) | CRU (Own + Student) | CR (Own) | CR (Children) | CR (Own) | CR (Own) | CR (Own) | CR (Own) |
| **Daily Diary & Homework** | R | CRUD | R | CRUD (Assigned) | R (Class) | R (Children) | — | — | — | — |
| **Assignments & Submissions** | R | R | R | CRUD (Grade) | CRU (Submit) | R (Children) | — | — | — | — |
| **Study Planner** | — | — | — | — | CRUD (Own) | R (Children) | — | — | — | — |
| **Exams & Marks** | R | CRUD | CRU (Publish) | CRU (Assigned) | R (Published) | R (Children Pub.) | — | — | — | — |
| **Grading Policies** | CRUD | CRUD | CRU | R | R | R | — | — | — | — |
| **Extra-Curricular** | R | CRUD | R | R | R / Join | R (Children) | — | — | — | CRUD |
| **Fees, Invoices & Payments** | R | CRUD | R | — | R (Own) | R (Children) | CRUD | R (Admission) | — | — |
| **Notices & Notifications** | CRUD | CRUD | CRUD | C (Class) / R | R | R | R | R | R | C (Activity) / R |
| **Class Routine** | R | CRUD | R | R | R | R | — | R | — | — |
| **Library** | R | CRUD | R | R | R (Own History) | R (Children) | — | — | CRUD | — |
| **Audit Logs** | R | R (School) | R | — | — | — | — | — | — | — |

---

## 3. Critical Ownership Rules

1. **School Isolation:** Every non-`super_admin` query MUST include `schoolId: session.user.schoolId`.
2. **Parent-Child Enforcement:** Before returning any student record (attendance, diary, marks, invoices, leave, study plan), the API verifies `studentId` is in the authenticated parent's `guardian.studentIds`.
3. **Teacher Assignment Enforcement:** Teachers can only mark attendance, write diary entries, or enter marks for classes/subjects they are assigned to (or where they are class teacher).
4. **Published Results Only:** Students and Parents can only view exam results where `exam.isPublished === true`.
