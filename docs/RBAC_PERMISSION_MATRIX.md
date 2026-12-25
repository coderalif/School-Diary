# RBAC Permission Matrix — School Diary (v1)

All permissions are enforced **server-side** via `src/modules/identity/policy.ts` (`requireSession`, `requireMembership`, `requirePermission`) and domain ownership helpers (`src/modules/people/policy.ts`).

---

## 1. Active v1 Roles (6 Roles)

1. `SUPER_ADMIN` — Platform-level oversight (cross-school).
2. `SCHOOL_ADMIN` — Full administration of their active school.
3. `TEACHER` — Assigned classes/sections/subjects: attendance, digital diary, pre-publish marks entry, notices, classroom brief AI.
4. `ACCOUNTANT` — Fee structures, invoices, manual Cash/Bank-slip approval, BDT ledger (strictly blocked from exam marks).
5. `PARENT` — Strictly linked children only: attendance, class diary, published exam results, fees/invoices, notices, study planner AI.
6. `STUDENT` — Own profile, attendance, class diary, published exam results, routine, notices, study planner AI.

*(Additional SaaS roles such as Principal, Receptionist, Librarian, and Activity Coordinator remain deferred to v2.)*

---

## 2. Module Permission Matrix

Legend: **C** = Create, **R** = Read, **U** = Update, **D** = Delete, **A** = Approve/Publish, **Own** = Self / Linked Children / Assigned Sections only.

| Resource | SUPER_ADMIN | SCHOOL_ADMIN | TEACHER | ACCOUNTANT | PARENT | STUDENT |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **School Profile** | CRUD | RU | R | R | R | R |
| **Sessions / Classes / Routines** | CRUD | CRUD | R | R (Session) | R | R |
| **Students & Guardians** | CRUD | CRUD | R (Assigned) | R (Billing ref) | R (Children) | R (Self) |
| **Teachers & Staff** | CRUD | CRUD | R | — | — | — |
| **Daily Attendance** | R | CRUD | CRU (Assigned) | — | R (Children) | R (Self) |
| **Digital Diary & Homework** | R | CRUD | CRUD (Assigned) | — | R (Children Class) | R (Own Class) |
| **Exams & Publish Lock** | CRUDA | CRUDA | R | — | R (Published) | R (Published) |
| **Marks Entry & Report Cards** | R | CRU | CRU (Assigned, Unlocked) | **Blocked (403)** | R (Children, Pub.) | R (Self, Pub.) |
| **Invoices & Fee Structures** | R | CRUD | **Blocked (403)** | CRUD | R (Children) | R (Self) |
| **Payments & Ledger Approval** | RA | CRA | **Blocked (403)** | CRA | CR (Children) | R (Self) |
| **Notices** | CRUD | CRUD | CR (Class) | R | R | R |
| **Classroom Brief AI (Core 1)** | — | C | C (Assigned) | — | — | — |
| **Study Planner AI (Core 2)** | — | — | — | — | C (Children) | C (Self) |
