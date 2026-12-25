# Development Roadmap & Status — School Diary

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 0** | Research, SRS, System Architecture, DB Schema, RBAC, API Spec | **Completed** |
| **Phase 1** | Foundation, Design System, BD Config (`src/lib/config/bd.ts`), UI Primitives, Responsive Shell | **Completed** |
| **Phase 2** | Authentication (`bcryptjs`, HMAC `HttpOnly` TTL sessions), Persistent Rate Limiter, RBAC Guards | **Completed** |
| **Phase 3** | School Profile, Transactional Academic Sessions, Shifts, Classes, Sections, Subjects, Holidays | **Completed** |
| **Phase 4** | Students, Multi-Student Guardians, Non-Destructive Session Enrollments/Promotion, Teachers, Staff | **Completed** |
| **Phase 5** | Daily Attendance (`Asia/Dhaka` `dateKey`), Digital Diary, Conflict-Checked Class Routines | **Completed** |
| **Phase 6** | Configurable Grading/GPA, Exam Publish Lock, Report Cards, Integer-Paisa Billing & Webhooks | **Completed** |
| **Phase 7** | Targeted Notices, Real-DB Role KPI Dashboards, 2-School Seed Script (`scripts/seed.ts`) | **Completed** |
| **EJP-14** | Bounded AI Agents: Core 1 (Teacher Classroom Brief) & Core 2 (Study Planner & Parent Progress) | **Completed** |
| **Hardening** | Proxy Bot Shield (`src/proxy.ts`), CSP/HSTS, Payload/Query Caps, Webhook Replay Window, 44px Touch Targets | **Completed** |
| **v2 (Future)** | Library Management, Heavy BI Charts, Principal / Receptionist / Librarian / Activity Coordinator Portals | **Deferred** |
