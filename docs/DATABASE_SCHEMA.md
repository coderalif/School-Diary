# Database Schema & Relationships — School Diary

**Database:** MongoDB Atlas with Mongoose ODM  
**Design Rules:**
- Every school-owned collection includes `schoolId: ObjectId` (indexed) for multi-school isolation.
- No unbounded embedded arrays (e.g., submissions, marks, payments live in their own collections).
- Historical academic records are preserved via `academicYearId` and `enrollments`.
- Multi-document operations (e.g., Student Admission + Enrollment + Guardian linking, Invoice + Payment) use MongoDB `ClientSession` transactions.

---

## 1. Core Collections

### 1.1 Identity & School Setup
- **`schools`**: `_id`, `name`, `nameBn`, `code` (unique), `address` (`division`, `district`, `upazila`, `street`, `streetBn`), `phone`, `email`, `logoUrl`, `timezone` (`Asia/Dhaka`), `currency` (`BDT`), `isActive`, `timestamps`.
- **`users`**: `_id`, `schoolId` (nullable only for `super_admin`), `name`, `nameBn`, `email` (unique), `passwordHash`, `role` (`super_admin | school_admin | principal | teacher | student | parent | accountant | receptionist | librarian | activity_coordinator`), `phone`, `avatarUrl`, `isActive`, `lastLoginAt`, `resetTokenHash`, `resetTokenExpiresAt`, `timestamps`.
- **`loginHistory`**: `_id`, `userId`, `schoolId`, `ipAddress`, `userAgent`, `status` (`success | failed`), `createdAt`.
- **`academicYears`**: `_id`, `schoolId`, `name` (e.g. `"2026"`), `startDate`, `endDate`, `isCurrent`, `isArchived`, `timestamps`. (Unique index: `schoolId + name`).
- **`classes`**: `_id`, `schoolId`, `name` (e.g. `"Class 6"`), `numericOrder`, `isActive`, `timestamps`.
- **`sections`**: `_id`, `schoolId`, `classId`, `name` (e.g. `"A"`), `classTeacherId` (ref `teachers`), `roomId` (ref `classrooms`), `capacity`, `timestamps`.
- **`subjects`**: `_id`, `schoolId`, `name`, `nameBn`, `code`, `classId`, `isOptional`, `timestamps`.
- **`classrooms`**: `_id`, `schoolId`, `roomNumber`, `building`, `capacity`, `timestamps`.
- **`holidays`**: `_id`, `schoolId`, `academicYearId`, `title`, `type` (`government | school`), `startDate`, `endDate`, `description`, `timestamps`.

### 1.2 People & Enrollment
- **`students`**: `_id`, `schoolId`, `userId` (ref `users`), `admissionNumber` (unique per school), `studentId` (unique per school), `name`, `nameBn`, `dob`, `gender`, `bloodGroup`, `photoUrl`, `address`, `guardianIds` (`[ObjectId]` ref `guardians`), `status` (`active | promoted | transferred | withdrawn`), `timestamps`.
- **`guardians`**: `_id`, `schoolId`, `userId` (ref `users`), `name`, `nameBn`, `phone`, `email`, `relation` (`father | mother | guardian`), `occupation`, `address`, `studentIds` (`[ObjectId]` ref `students`), `timestamps`.
- **`enrollments`**: `_id`, `schoolId`, `studentId`, `academicYearId`, `classId`, `sectionId`, `rollNumber`, `status` (`active | completed | transferred`), `timestamps`. (Unique index: `schoolId + studentId + academicYearId`).
- **`teachers`**: `_id`, `schoolId`, `userId` (ref `users`), `employeeId` (unique per school), `name`, `nameBn`, `qualification`, `designation`, `assignedSubjectIds`, `assignedClassIds`, `employmentStatus` (`active | on_leave | resigned`), `joiningDate`, `timestamps`.
- **`staff`**: `_id`, `schoolId`, `userId` (ref `users`), `employeeId`, `department`, `designation`, `employmentStatus`, `joiningDate`, `timestamps`.

### 1.3 Daily Operations: Attendance, Leave, Diary & Study Planner
- **`attendance`**: `_id`, `schoolId`, `academicYearId`, `classId`, `sectionId`, `studentId` (or `teacherId` for staff attendance), `targetType` (`student | teacher`), `date` (normalized UTC midnight for `Asia/Dhaka` date), `session` (`morning | afternoon | full_day`), `status` (`present | absent | late | leave`), `markedBy` (ref `users`), `remarks`, `timestamps`.
  - **Unique Index:** `schoolId + targetType + studentId + date + session` (sparse/partial) to strictly prevent duplicate attendance.
- **`leaveRequests`**: `_id`, `schoolId`, `academicYearId`, `applicantType` (`student | teacher`), `applicantUserId`, `studentId` (optional), `classId` (optional), `startDate`, `endDate`, `reason`, `status` (`pending | approved | rejected`), `reviewedBy` (ref `users`), `reviewNote`, `timestamps`.
- **`diaryEntries`** (Daily Digital Diary & Homework): `_id`, `schoolId`, `academicYearId`, `classId`, `sectionId`, `subjectId`, `teacherId`, `date`, `title`, `classwork`, `homework`, `lessonNotes`, `dueDate`, `attachments` (`[{ url, publicId, name, mimeType, size }]`), `timestamps`.
- **`assignments`**: `_id`, `schoolId`, `academicYearId`, `classId`, `sectionId`, `subjectId`, `teacherId`, `title`, `description`, `dueDate`, `maxPoints`, `attachments`, `timestamps`.
- **`submissions`**: `_id`, `schoolId`, `assignmentId`, `studentId`, `content`, `attachments`, `submittedAt`, `status` (`submitted | late | graded`), `marks`, `feedback`, `gradedBy`, `timestamps`. (Unique index: `schoolId + assignmentId + studentId`).
- **`studyPlans`** (Student Study Planner): `_id`, `schoolId`, `studentId`, `title`, `subjectId` (optional), `plannedDate`, `durationMinutes`, `priority` (`low | medium | high`), `status` (`todo | in_progress | completed`), `notes`, `timestamps`.

### 1.4 Examinations & Grading
- **`gradingPolicies`**: `_id`, `schoolId`, `name`, `isDefault`, `rules` (`[{ minPercentage, maxPercentage, grade, gradePoint, remarks }]`), `timestamps`.
- **`exams`**: `_id`, `schoolId`, `academicYearId`, `name`, `examType`, `gradingPolicyId`, `startDate`, `endDate`, `isPublished`, `schedules` (`[{ classId, subjectId, examDate, startTime, endTime, maxMarks, passMarks, roomId }]`), `timestamps`.
- **`marks`**: `_id`, `schoolId`, `examId`, `academicYearId`, `classId`, `sectionId`, `subjectId`, `studentId`, `obtainedMarks`, `maxMarks`, `passMarks`, `grade`, `gradePoint`, `isAbsent`, `enteredBy`, `timestamps`. (Unique index: `schoolId + examId + subjectId + studentId`).

### 1.5 Extra-Curricular, Routine, Notices & Library
- **`activities`** (Extra-Curricular): `_id`, `schoolId`, `academicYearId`, `title`, `category` (`sports | cultural | club | competition | community`), `coordinatorId` (ref `users`), `schedule`, `description`, `maxParticipants`, `status` (`active | completed | cancelled`), `timestamps`.
- **`activityParticipations`**: `_id`, `schoolId`, `activityId`, `studentId`, `role`, `achievement`, `attendanceCount`, `timestamps`. (Unique index: `schoolId + activityId + studentId`).
- **`routines`**: `_id`, `schoolId`, `academicYearId`, `classId`, `sectionId`, `dayOfWeek` (`sunday..thursday`), `periodNumber`, `startTime`, `endTime`, `subjectId`, `teacherId`, `roomId`, `isBreak`, `timestamps`.
  - **Conflict Rules (enforced in service):** No overlapping `teacherId` or `roomId` on the same `dayOfWeek` and time range within the same `academicYearId`.
- **`notices`**: `_id`, `schoolId`, `title`, `content`, `audience` (`all | teachers | students | parents | class`), `targetClassIds`, `authorId`, `isPinned`, `publishedAt`, `timestamps`.
- **`notifications`**: `_id`, `schoolId`, `userId`, `title`, `message`, `type`, `referenceId`, `isRead`, `readAt`, `createdAt`.
- **`books`**: `_id`, `schoolId`, `title`, `author`, `isbn`, `category`, `totalCopies`, `availableCopies`, `shelfLocation`, `timestamps`.
- **`bookIssues`**: `_id`, `schoolId`, `bookId`, `studentId`, `issuedBy`, `issueDate`, `dueDate`, `returnDate`, `fineAmountBdt`, `status` (`issued | returned | overdue`), `timestamps`.

### 1.6 Finance & Audit
- **`feeStructures`**: `_id`, `schoolId`, `academicYearId`, `classId`, `name`, `category` (`admission | tuition | exam | transport | other`), `amountBdt`, `frequency` (`one_time | monthly | term`), `isActive`, `timestamps`.
- **`invoices`**: `_id`, `schoolId`, `academicYearId`, `studentId`, `invoiceNumber` (unique per school), `items` (`[{ title, amountBdt }]`), `discountBdt`, `totalAmountBdt`, `paidAmountBdt`, `dueDate`, `status` (`unpaid | partial | paid | cancelled`), `timestamps`.
- **`payments`**: `_id`, `schoolId`, `invoiceId`, `studentId`, `receiptNumber` (unique per school), `amountBdt`, `method` (`cash | bank | mfs`), `referenceNumber`, `receivedBy`, `paidAt`, `notes`, `timestamps`.
- **`auditLogs`**: `_id`, `schoolId`, `actorUserId`, `action`, `resource`, `resourceId`, `metadata`, `ipAddress`, `createdAt`.
