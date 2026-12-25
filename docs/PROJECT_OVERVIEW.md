# School Diary — Project Overview

**Product Name:** School Diary (Smart School Management & Digital Diary Platform)  
**Target Market:** Bangladesh (Multi-tenant SaaS architecture, 2-school isolation verified)  
**Interface Language:** English (with full UTF-8 support for Bengali names, addresses, and notes)  
**Currency & Locale:** BDT (`৳`, stored in integer paisa), Timezone `Asia/Dhaka` (UTC+6), Phone `+880`, Date display `DD/MM/YYYY`

---

## 1. Vision & Scope (v1 Implemented + EJP-14 AI Agents)

School Diary is a multi-tenant **School Management & Digital Student Diary Platform** connecting school administrators, teachers, accountants, parents, and students.

- **v1 Core Modules:** Authentication & Session Security, School & Academic Setup (Sessions, Shifts, Classes, Sections, Subjects, Holidays, Conflict-Checked Routines), Students/Guardians/Teachers/Staff, Daily Attendance, Digital Diary & Homework, Configurable Exams & Report Cards, BDT Integer-Paisa Billing & Receipts (Manual Approval + Idempotent Webhook), Targeted Notices, and Real-DB Role Dashboards.
- **EJP-14 Bounded AI Agents:** Teacher Diary & Classroom Brief Agent (Core 1) and Study Planner & Parent Progress Agent (Core 2) with server-side RBAC/ownership checks, de-identified evidence IDs, MongoDB daily quotas, and labeled deterministic fallback.
- **v2 Deferred:** Library management, heavy BI analytics, and secondary roles (`Principal`, `Receptionist`, `Librarian`, `Activity Coordinator`).

---

## 2. Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.3` (App Router) + React `19` + TypeScript `5` | Unified modular monolith, Server Components, Route Handlers, `src/proxy.ts` |
| **Styling & UI** | Tailwind CSS `4` + Lucide React + `next-themes` | Clean SaaS design system, Light/Dark themes, `44px` mobile touch targets, print CSS |
| **Validation** | Zod `4` | Shared strict client & server validation |
| **Database** | MongoDB Atlas + Mongoose `9` | Compound tenant indexes, TTL sessions/quotas, atomic `withTransaction()` |
| **Auth & Security** | `bcryptjs` (cost 12) + HMAC-SHA256 `HttpOnly` sessions + Proxy Bot Shield | Server-side RBAC, parent-child isolation, persistent brute-force rate limiting |
| **AI Gateway** | OpenRouter / Groq / NVIDIA / Gemini / Ollama adapter | Bounded `8s` / `450` token server-only calls with zero PII leakage |
| **File Storage** | Cloudinary (signed uploads) | Secure logo and attachment uploads |
