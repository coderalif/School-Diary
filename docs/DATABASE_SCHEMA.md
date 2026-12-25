# Database Schema & Compound Indexes — School Diary (v1)

**Database:** MongoDB Atlas (Mongoose ODM)  
**Core Invariants:**
- Every school-owned document includes a required, indexed `schoolId` (`ObjectId`).
- All monetary values are stored in **integer paisa** (`amountPaisa`, `waiverPaisa`, `finePaisa`, `totalPaisa`, `paidPaisa`).
- Multi-document mutations use `withTransaction()` (`ClientSession`).

---

## 1. Identity, Sessions & Security (`src/modules/identity/`, `src/modules/ai/`)

| Collection | Key Fields | Indexes |
| :--- | :--- | :--- |
| `users` | `email` (sparse), `phone` (`+880`, sparse), `passwordHash` (`select: false`), `name`, `nameBn`, `isActive` | `email` (`unique, sparse`), `phone` (`unique, sparse`) |
| `school_memberships` | `userId`, `schoolId` (nullable for `SUPER_ADMIN`), `role`, `status` (`ACTIVE\|SUSPENDED\|INVITED`), `linkedStudentIds` | `{ userId: 1, schoolId: 1 }` (`unique`), `{ schoolId: 1, role: 1, status: 1 }` |
| `sessions` | `tokenHash` (SHA-256), `userId`, `activeSchoolId`, `expiresAt` | `tokenHash` (`unique`), `expiresAt` (`TTL expireAfterSeconds: 0`), `userId` |
| `login_attempts` | `key` (`ip::identifier`), `count`, `expiresAt` | `key` (`unique`), `expiresAt` (`TTL expireAfterSeconds: 0`) |
| `ai_quotas` | `key` (`user:<id>` or `global`), `dateKey`, `count`, `expiresAt` | `{ key: 1, dateKey: 1 }` (`unique`), `expiresAt` (`TTL expireAfterSeconds: 0`) |
| `ai_audit_logs` | `schoolId`, `actorUserId`, `agentName`, `mode`, `provider`, `model`, `durationMs` | `{ schoolId: 1, createdAt: -1 }` |

---

## 2. School & Academic Setup (`src/modules/academics/`)

| Collection | Key Fields | Compound Indexes |
| :--- | :--- | :--- |
| `schools` | `name`, `nameBn`, `code`, `address`, `phone`, `email`, `logoUrl`, `timezone` (`Asia/Dhaka`), `currency` (`BDT`) | `code` (`unique`) |
| `academic_sessions` | `schoolId`, `name`, `startDate`, `endDate`, `isCurrent` | `{ schoolId: 1, name: 1 }` (`unique`), `{ schoolId: 1, isCurrent: 1 }` |
| `shifts` | `schoolId`, `name`, `nameBn`, `startTime`, `endTime` | `{ schoolId: 1, name: 1 }` (`unique`) |
| `academic_classes` | `schoolId`, `name`, `nameBn`, `numericOrder` | `{ schoolId: 1, name: 1 }` (`unique`), `{ schoolId: 1, numericOrder: 1 }` |
| `academic_sections` | `schoolId`, `sessionId`, `classId`, `shiftId`, `name`, `capacity` | `{ schoolId: 1, sessionId: 1, classId: 1, name: 1 }` (`unique`) |
| `academic_subjects` | `schoolId`, `classId`, `name`, `nameBn`, `code`, `isOptional` | `{ schoolId: 1, classId: 1, code: 1 }` (`unique`) |
| `holidays` | `schoolId`, `sessionId`, `title`, `titleBn`, `type`, `startDate`, `endDate` | `{ schoolId: 1, sessionId: 1, startDate: 1 }` |
| `class_routines` | `schoolId`, `sessionId`, `classId`, `sectionId`, `dayOfWeek`, `periodNo`, `startTime`, `endTime`, `subjectId`, `teacherId`, `roomNo` | `{ schoolId, sessionId, classId, sectionId, dayOfWeek, periodNo }`, `{ schoolId, sessionId, dayOfWeek, teacherId }`, `{ schoolId, sessionId, dayOfWeek, roomNo }` |

---

## 3. People & Enrollments (`src/modules/people/`)

| Collection | Key Fields | Compound Indexes |
| :--- | :--- | :--- |
| `people_students` | `schoolId`, `userId`, `admissionNumber`, `studentId`, `name`, `nameBn`, `dob`, `gender`, `guardianIds`, `status` | `{ schoolId: 1, admissionNumber: 1 }` (`unique`), `{ schoolId: 1, studentId: 1 }` (`unique`), `{ schoolId: 1, status: 1, name: 1 }` |
| `enrollments` | `schoolId`, `sessionId`, `studentId`, `classId`, `sectionId`, `rollNo`, `status` | `{ schoolId, sessionId, classId, sectionId, rollNo }` (`unique`), `{ schoolId, sessionId, studentId }` (`unique`) |
| `people_guardians` | `schoolId`, `userId`, `name`, `nameBn`, `phone`, `relation`, `studentIds` | `{ schoolId: 1, phone: 1 }`, `{ schoolId: 1, userId: 1 }` |
| `people_teachers` | `schoolId`, `userId`, `employeeId`, `name`, `nameBn`, `phone`, `designation`, `employmentStatus` | `{ schoolId: 1, employeeId: 1 }` (`unique`) |
| `teacher_assignments` | `schoolId`, `sessionId`, `teacherId`, `classId`, `sectionId`, `subjectId`, `isClassTeacher` | `{ schoolId, sessionId, teacherId, classId, sectionId, subjectId }` (`unique`) |
| `people_staff` | `schoolId`, `userId`, `employeeId`, `name`, `phone`, `department`, `designation` | `{ schoolId: 1, employeeId: 1 }` (`unique`) |

---

## 4. Operations, Exams, Billing & Notices

| Collection | Key Fields | Compound Indexes |
| :--- | :--- | :--- |
| `daily_attendance` | `schoolId`, `sessionId`, `classId`, `sectionId`, `studentId`, `dateKey` (`YYYY-MM-DD` Dhaka), `status`, `markedBy` | `{ schoolId: 1, sessionId: 1, studentId: 1, dateKey: 1 }` (`unique`) |
| `diaryentries` | `schoolId`, `sessionId`, `classId`, `sectionId`, `subjectId`, `teacherId`, `dateKey`, `title`, `classwork`, `homework`, `dueDate` | `{ schoolId: 1, classId: 1, sectionId: 1, dateKey: -1 }` |
| `exams` | `schoolId`, `sessionId`, `name`, `examType`, `startDate`, `endDate`, `isPublished`, `gradingScale` | `{ schoolId: 1, sessionId: 1, isPublished: 1 }` |
| `marks` | `schoolId`, `examId`, `sessionId`, `classId`, `subjectId`, `studentId`, `obtainedMarks`, `maxMarks`, `passMarks`, `grade`, `gradePoint`, `isAbsent` | `{ schoolId: 1, examId: 1, subjectId: 1, studentId: 1 }` (`unique`) |
| `fee_structures` | `schoolId`, `sessionId`, `classId`, `name`, `category`, `amountPaisa`, `frequency` | `{ schoolId: 1, sessionId: 1, classId: 1 }` |
| `billing_invoices` | `schoolId`, `sessionId`, `studentId`, `invoiceNumber`, `items`, `waiverPaisa`, `finePaisa`, `totalPaisa`, `paidPaisa`, `status` | `{ schoolId: 1, invoiceNumber: 1 }` (`unique`), `{ schoolId: 1, studentId: 1, status: 1 }` |
| `ledger_transactions` | `schoolId`, `invoiceId`, `studentId`, `receiptNumber`, `amountPaisa`, `method`, `gatewayTxnId`, `approvalStatus`, `approvedBy` | `{ schoolId: 1, receiptNumber: 1 }` (`unique`), `{ schoolId: 1, gatewayTxnId: 1 }` (`unique, sparse`) |
| `school_notices` | `schoolId`, `title`, `content`, `audience`, `targetClassId`, `channel`, `deliveryStatus`, `publishedAt` | `{ schoolId: 1, publishedAt: -1 }`, `{ schoolId: 1, audience: 1, publishedAt: -1 }` |
