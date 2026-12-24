# School Diary — Project Overview

**Product Name:** School Diary (Smart School Management & Digital Diary Platform)  
**Target Market:** Bangladesh (Multi-school SaaS ready, single-school MVP first)  
**Interface Language:** English (with full UTF-8 support for Bengali names, addresses, and notes)  
**Currency & Locale:** BDT (`৳`), Timezone `Asia/Dhaka` (UTC+6), Phone `+880`, Date display `DD/MM/YYYY`

---

## 1. Vision & Purpose

School Diary is a production-oriented, multi-role **School Management & Digital Student Diary Platform** tailored for Bangladeshi schools while following international SaaS engineering standards. It connects school administration, teachers, students, parents/guardians, and activity coordinators in one unified, role-secured workspace.

Unlike a basic CRUD demo, School Diary enforces:
- Strict server-side Role-Based Access Control (RBAC) and school-level data isolation (`schoolId`).
- Parent-child relationship enforcement (parents can **only** access records of students linked to their account).
- Configurable academic years, classes, sections, subjects, and grading policies (no hardcoded Bangladeshi board rules).
- Real database persistence, server-side Zod validation, audit logging, and clean modular architecture.

---

## 2. Reconciled Requirements & Scope Alignment

During Phase 0 research, two requirement sources were reconciled:
1. **EJP Core Digital Diary Specification** (5 primary roles including `Activity Coordinator`, Student Leave Management, Daily Diary, Attendance, Homework, Study Planner, Results, Extra-Curricular, Demo Credentials).
2. **Full 12-Module SaaS Blueprint** (9 roles including `Principal`, `Accountant`, `Receptionist`, `Librarian`, plus Finance, Routine, Library, and Reports).

### Unified Resolution
- **Unified Role Set (10 Roles):** Combines the 9 SaaS roles (`super_admin`, `school_admin`, `principal`, `teacher`, `student`, `parent`, `accountant`, `receptionist`, `librarian`) with `activity_coordinator` from the EJP core specification.
- **Prioritized Execution:** Core Digital Diary & EJP workflows (Auth, School/Class setup, Students/Teachers, Daily Diary, Attendance, Student/Teacher Leave, Homework, Study Planner, Results, Extra-Curricular, Parent/Student Portals) are prioritized in Phases 1–7, followed by Finance, Library, and Advanced Analytics/Exports in Phase 8.

---

## 3. Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + React + TypeScript | Unified full-stack monolith, SSR/RSC support, Route Handlers for API |
| **Styling & UI** | Tailwind CSS + shadcn/ui + Lucide React | Consistent, accessible, minimal SaaS design system |
| **Charts** | Recharts | Declarative, responsive analytics charts |
| **Validation** | Zod + React Hook Form | Shared type-safe client & server validation |
| **Database** | MongoDB Atlas + Mongoose | Flexible schema with strict validation, indexes, and transactions |
| **Authentication** | Auth.js (NextAuth v5) / Secure JWT Session Cookies + bcryptjs | Industry-standard session security & password hashing |
| **File Storage** | Cloudinary | Secure, signed uploads for student photos & assignment files |
| **Deployment** | GitHub + Vercel | Seamless CI/CD and production hosting |
