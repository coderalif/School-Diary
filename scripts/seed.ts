/**
 * 2-School Isolation Seed Script for School Diary.
 * Run with: node --experimental-strip-types scripts/seed.ts (requires MONGODB_URI).
 * Seeds two isolated schools with overlapping roll numbers and student IDs to prove tenant isolation.
 */
import { connectDB } from "../src/lib/db/mongoose.ts";
import { hashPassword } from "../src/modules/identity/password.ts";
import { IdentityUserModel, MembershipModel } from "../src/modules/identity/models.ts";
import {
  AcademicClassModel,
  AcademicSectionModel,
  AcademicSessionRecordModel,
  AcademicSubjectModel,
  HolidayModel,
  SchoolProfileModel,
} from "../src/modules/academics/models.ts";
import { RoutineSlotModel } from "../src/modules/academics/routine-models.ts";
import { DailyAttendanceModel } from "../src/modules/attendance/models.ts";
import {
  BillingInvoiceModel,
  FeeStructureModel,
  LedgerTransactionModel,
} from "../src/modules/billing/models.ts";
import { DiaryEntryModel } from "../src/modules/diary/models.ts";
import { ExamModel, MarkModel } from "../src/modules/exams/models.ts";
import { SchoolNoticeModel } from "../src/modules/notices/models.ts";
import {
  EnrollmentModel,
  GuardianProfileModel,
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "../src/modules/people/models.ts";

async function seedSchool(params: {
  code: string;
  name: string;
  nameBn: string;
  adminEmail: string;
  teacherEmail: string;
  accountantEmail: string;
  parentEmail: string;
  studentEmail: string;
  passwordHash: string;
}) {
  const school = await SchoolProfileModel.findOneAndUpdate(
    { code: params.code },
    {
      $setOnInsert: {
        name: params.name,
        nameBn: params.nameBn,
        code: params.code,
        phone: "+8801711000000",
        email: params.adminEmail,
      },
    },
    { upsert: true, new: true }
  );

  const session = await AcademicSessionRecordModel.findOneAndUpdate(
    { schoolId: school._id, name: "2026" },
    {
      $setOnInsert: {
        schoolId: school._id,
        name: "2026",
        startDate: new Date("2026-01-01"),
        endDate: new Date("2026-12-31"),
        isCurrent: true,
      },
    },
    { upsert: true, new: true }
  );

  const cls = await AcademicClassModel.findOneAndUpdate(
    { schoolId: school._id, name: "Class 6" },
    { $setOnInsert: { schoolId: school._id, name: "Class 6", numericOrder: 6 } },
    { upsert: true, new: true }
  );

  const section = await AcademicSectionModel.findOneAndUpdate(
    { schoolId: school._id, sessionId: session._id, classId: cls._id, name: "A" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        classId: cls._id,
        name: "A",
        capacity: 40,
      },
    },
    { upsert: true, new: true }
  );

  const subject = await AcademicSubjectModel.findOneAndUpdate(
    { schoolId: school._id, classId: cls._id, code: "BAN101" },
    {
      $setOnInsert: {
        schoolId: school._id,
        classId: cls._id,
        name: "Bangla 1st Paper",
        nameBn: "বাংলা ১ম পত্র",
        code: "BAN101",
      },
    },
    { upsert: true, new: true }
  );

  const mathSubject = await AcademicSubjectModel.findOneAndUpdate(
    { schoolId: school._id, classId: cls._id, code: "MAT101" },
    {
      $setOnInsert: {
        schoolId: school._id,
        classId: cls._id,
        name: "Mathematics",
        nameBn: "গণিত",
        code: "MAT101",
      },
    },
    { upsert: true, new: true }
  );

  const engSubject = await AcademicSubjectModel.findOneAndUpdate(
    { schoolId: school._id, classId: cls._id, code: "ENG101" },
    {
      $setOnInsert: {
        schoolId: school._id,
        classId: cls._id,
        name: "English 1st Paper",
        nameBn: "ইংরেজি ১ম পত্র",
        code: "ENG101",
      },
    },
    { upsert: true, new: true }
  );

  const createUserWithRole = async (
    email: string,
    name: string,
    role: "SCHOOL_ADMIN" | "TEACHER" | "ACCOUNTANT" | "PARENT" | "STUDENT",
    linkedStudentIds: unknown[] = []
  ) => {
    const user = await IdentityUserModel.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, name, passwordHash: params.passwordHash, isActive: true } },
      { upsert: true, new: true }
    );
    await MembershipModel.findOneAndUpdate(
      { userId: user._id, schoolId: school._id },
      { $set: { role, status: "ACTIVE", linkedStudentIds } },
      { upsert: true, new: true }
    );
    return user;
  };

  const adminUser = await createUserWithRole(params.adminEmail, `${params.name} Admin`, "SCHOOL_ADMIN");
  const accountantUser = await createUserWithRole(params.accountantEmail, `${params.name} Accountant`, "ACCOUNTANT");
  const teacherUser = await createUserWithRole(
    params.teacherEmail,
    `${params.name} Teacher`,
    "TEACHER"
  );
  const studentUser = await createUserWithRole(
    params.studentEmail,
    "Arafat Hossain",
    "STUDENT"
  );

  // Overlapping studentId, admissionNumber, and rollNo: 1 across both schools!
  const student = await StudentProfileModel.findOneAndUpdate(
    { schoolId: school._id, studentId: "STU-001" },
    {
      $setOnInsert: {
        schoolId: school._id,
        userId: studentUser._id,
        admissionNumber: "ADM-001",
        studentId: "STU-001",
        name: "Arafat Hossain",
        nameBn: "আরাফাত হোসেন",
        dob: new Date("2014-03-15"),
        gender: "male",
        status: "ACTIVE",
      },
    },
    { upsert: true, new: true }
  );

  await EnrollmentModel.findOneAndUpdate(
    { schoolId: school._id, sessionId: session._id, studentId: student._id },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        studentId: student._id,
        classId: cls._id,
        sectionId: section._id,
        rollNo: 1,
        status: "ACTIVE",
      },
    },
    { upsert: true, new: true }
  );

  const parentUser = await createUserWithRole(
    params.parentEmail,
    "Kamrul Islam",
    "PARENT",
    [student._id]
  );

  await GuardianProfileModel.findOneAndUpdate(
    { schoolId: school._id, phone: "+8801700000001" },
    {
      $setOnInsert: {
        schoolId: school._id,
        userId: parentUser._id,
        name: "Kamrul Islam",
        phone: "+8801700000001",
        relation: "father",
        studentIds: [student._id],
      },
    },
    { upsert: true, new: true }
  );

  const teacher = await TeacherProfileModel.findOneAndUpdate(
    { schoolId: school._id, employeeId: "TCH-001" },
    {
      $setOnInsert: {
        schoolId: school._id,
        userId: teacherUser._id,
        employeeId: "TCH-001",
        name: `${params.name} Teacher`,
        phone: "+8801700000002",
        designation: "Assistant Teacher",
      },
    },
    { upsert: true, new: true }
  );

  await TeacherAssignmentModel.findOneAndUpdate(
    {
      schoolId: school._id,
      sessionId: session._id,
      teacherId: teacher._id,
      classId: cls._id,
      sectionId: section._id,
      subjectId: subject._id,
    },
    { $setOnInsert: { isClassTeacher: true } },
    { upsert: true, new: true }
  );

  for (const extraSub of [mathSubject, engSubject]) {
    await TeacherAssignmentModel.findOneAndUpdate(
      {
        schoolId: school._id,
        sessionId: session._id,
        teacherId: teacher._id,
        classId: cls._id,
        sectionId: section._id,
        subjectId: extraSub._id,
      },
      { $setOnInsert: { isClassTeacher: false } },
      { upsert: true, new: true }
    );
  }

  // Weekly Sunday–Thursday Class Routine (managed by School Admin, viewed by Teacher/Student)
  const weeklyRoutine = [
    { dayOfWeek: "SUN" as const, periodNo: 1, startTime: "08:30", endTime: "09:15", subjectId: subject._id, roomNo: "101" },
    { dayOfWeek: "SUN" as const, periodNo: 2, startTime: "09:15", endTime: "10:00", subjectId: mathSubject._id, roomNo: "101" },
    { dayOfWeek: "MON" as const, periodNo: 1, startTime: "08:30", endTime: "09:15", subjectId: engSubject._id, roomNo: "101" },
    { dayOfWeek: "MON" as const, periodNo: 2, startTime: "09:15", endTime: "10:00", subjectId: mathSubject._id, roomNo: "101" },
    { dayOfWeek: "TUE" as const, periodNo: 1, startTime: "08:30", endTime: "09:15", subjectId: mathSubject._id, roomNo: "101" },
    { dayOfWeek: "WED" as const, periodNo: 1, startTime: "08:30", endTime: "09:15", subjectId: subject._id, roomNo: "101" },
    { dayOfWeek: "THU" as const, periodNo: 1, startTime: "08:30", endTime: "09:15", subjectId: engSubject._id, roomNo: "101" },
  ];
  for (const slot of weeklyRoutine) {
    await RoutineSlotModel.findOneAndUpdate(
      {
        schoolId: school._id,
        sessionId: session._id,
        classId: cls._id,
        sectionId: section._id,
        dayOfWeek: slot.dayOfWeek,
        periodNo: slot.periodNo,
      },
      {
        $setOnInsert: {
          schoolId: school._id,
          sessionId: session._id,
          classId: cls._id,
          sectionId: section._id,
          dayOfWeek: slot.dayOfWeek,
          periodNo: slot.periodNo,
          startTime: slot.startTime,
          endTime: slot.endTime,
          subjectId: slot.subjectId,
          teacherId: teacher._id,
          roomNo: slot.roomNo,
        },
      },
      { upsert: true, new: true }
    );
  }

  // Recent Attendance (Asia/Dhaka dates)
  const formatDhakaKey = (offsetDays: number) =>
    new Date(Date.now() + offsetDays * 86400000 + 6 * 3600000).toISOString().slice(0, 10);
  const todayKey = formatDhakaKey(0);
  for (const [offset, status] of [
    [-3, "PRESENT"],
    [-2, "PRESENT"],
    [-1, "LATE"],
    [0, "PRESENT"],
  ] as const) {
    await DailyAttendanceModel.findOneAndUpdate(
      { schoolId: school._id, sessionId: session._id, studentId: student._id, dateKey: formatDhakaKey(offset) },
      {
        $setOnInsert: {
          schoolId: school._id,
          sessionId: session._id,
          classId: cls._id,
          sectionId: section._id,
          studentId: student._id,
          dateKey: formatDhakaKey(offset),
          status,
          markedBy: teacherUser._id,
        },
      },
      { upsert: true, new: true }
    );
  }

  // Daily Diary & Homework
  const tomorrowDate = new Date(Date.now() + 86400000);
  const diarySamples = [
    {
      subjectId: mathSubject._id,
      title: "Algebraic Formulae — Exercise 4.2",
      classwork: "Solved Questions 1 to 4 on the board.",
      homework: "Complete Questions 5 and 6 in the homework notebook.",
    },
    {
      subjectId: subject._id,
      title: "অধ্যায় ৩: ভাবসম্প্রসারণ ও অনুশীলনী",
      classwork: "মূল ভাব আলোচনা করা হয়েছে।",
      homework: "অনুশীলনীর সংক্ষিপ্ত প্রশ্ন ১–৫ লিখে আনতে হবে।",
    },
  ];
  for (const d of diarySamples) {
    await DiaryEntryModel.findOneAndUpdate(
      { schoolId: school._id, classId: cls._id, sectionId: section._id, subjectId: d.subjectId, dateKey: todayKey },
      {
        $setOnInsert: {
          schoolId: school._id,
          sessionId: session._id,
          classId: cls._id,
          sectionId: section._id,
          subjectId: d.subjectId,
          teacherId: teacher._id,
          dateKey: todayKey,
          title: d.title,
          classwork: d.classwork,
          homework: d.homework,
          dueDate: tomorrowDate,
        },
      },
      { upsert: true, new: true }
    );
  }

  // Published Half-Yearly Exam + Marks & Upcoming Final Exam
  const bdScale = [
    { minPercentage: 80, maxPercentage: 100, grade: "A+", gradePoint: 5.0 },
    { minPercentage: 70, maxPercentage: 79.99, grade: "A", gradePoint: 4.0 },
    { minPercentage: 60, maxPercentage: 69.99, grade: "A-", gradePoint: 3.5 },
    { minPercentage: 50, maxPercentage: 59.99, grade: "B", gradePoint: 3.0 },
    { minPercentage: 40, maxPercentage: 49.99, grade: "C", gradePoint: 2.0 },
    { minPercentage: 33, maxPercentage: 39.99, grade: "D", gradePoint: 1.0 },
  ];
  const halfYearly = await ExamModel.findOneAndUpdate(
    { schoolId: school._id, sessionId: session._id, name: "Half-Yearly Examination 2026" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        name: "Half-Yearly Examination 2026",
        examType: "half_yearly",
        startDate: new Date(Date.now() - 45 * 86400000),
        endDate: new Date(Date.now() - 35 * 86400000),
        isPublished: true,
        gradingScale: bdScale,
      },
    },
    { upsert: true, new: true }
  );
  await ExamModel.findOneAndUpdate(
    { schoolId: school._id, sessionId: session._id, name: "Final Examination 2026" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        name: "Final Examination 2026",
        examType: "final",
        startDate: new Date(Date.now() + 14 * 86400000),
        endDate: new Date(Date.now() + 24 * 86400000),
        isPublished: false,
        gradingScale: bdScale,
      },
    },
    { upsert: true, new: true }
  );

  for (const [subDoc, obtained, grade, gp] of [
    [mathSubject, 92, "A+", 5.0],
    [subject, 78, "A", 4.0],
    [engSubject, 84, "A+", 5.0],
  ] as const) {
    await MarkModel.findOneAndUpdate(
      { schoolId: school._id, examId: halfYearly._id, subjectId: subDoc._id, studentId: student._id },
      {
        $setOnInsert: {
          schoolId: school._id,
          examId: halfYearly._id,
          sessionId: session._id,
          classId: cls._id,
          subjectId: subDoc._id,
          studentId: student._id,
          obtainedMarks: obtained,
          maxMarks: 100,
          passMarks: 33,
          grade,
          gradePoint: gp,
          isAbsent: false,
          enteredBy: teacherUser._id,
        },
      },
      { upsert: true, new: true }
    );
  }

  // Fee Structure, Paid Invoice + Receipt, and Unpaid Monthly Invoice
  await FeeStructureModel.findOneAndUpdate(
    { schoolId: school._id, sessionId: session._id, classId: cls._id, name: "Monthly Tuition Fee" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        classId: cls._id,
        name: "Monthly Tuition Fee",
        category: "tuition",
        amountPaisa: 250000,
        frequency: "monthly",
      },
    },
    { upsert: true, new: true }
  );

  const paidInvoice = await BillingInvoiceModel.findOneAndUpdate(
    { schoolId: school._id, invoiceNumber: "INV-2026-001" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        studentId: student._id,
        invoiceNumber: "INV-2026-001",
        items: [{ title: "Monthly Tuition Fee — Session 2026", amountPaisa: 250000 }],
        waiverPaisa: 0,
        finePaisa: 0,
        totalPaisa: 250000,
        paidPaisa: 250000,
        dueDate: new Date(Date.now() - 10 * 86400000),
        status: "PAID",
      },
    },
    { upsert: true, new: true }
  );
  await LedgerTransactionModel.findOneAndUpdate(
    { schoolId: school._id, receiptNumber: "RCP-2026-001" },
    {
      $setOnInsert: {
        schoolId: school._id,
        invoiceId: paidInvoice._id,
        studentId: student._id,
        receiptNumber: "RCP-2026-001",
        amountPaisa: 250000,
        method: "CASH",
        approvalStatus: "APPROVED",
        approvedBy: accountantUser._id,
      },
    },
    { upsert: true, new: true }
  );
  await BillingInvoiceModel.findOneAndUpdate(
    { schoolId: school._id, invoiceNumber: "INV-2026-002" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        studentId: student._id,
        invoiceNumber: "INV-2026-002",
        items: [{ title: "Final Term Exam & Tuition Fee", amountPaisa: 250000 }],
        waiverPaisa: 0,
        finePaisa: 0,
        totalPaisa: 250000,
        paidPaisa: 0,
        dueDate: new Date(Date.now() + 7 * 86400000),
        status: "UNPAID",
      },
    },
    { upsert: true, new: true }
  );

  // Welcome Notice + Upcoming School Holiday
  await SchoolNoticeModel.findOneAndUpdate(
    { schoolId: school._id, title: "Class Routine & Final Exam Schedule Published" },
    {
      $setOnInsert: {
        schoolId: school._id,
        title: "Class Routine & Final Exam Schedule Published",
        content: "All students and parents are requested to review the updated Sunday–Thursday Class Routine and prepare for the upcoming Final Examination 2026.",
        audience: "ALL",
        channel: "IN_APP",
        deliveryStatus: "SENT",
        authorId: adminUser._id,
        isPinned: true,
      },
    },
    { upsert: true, new: true }
  );
  await HolidayModel.findOneAndUpdate(
    { schoolId: school._id, sessionId: session._id, title: "Winter Term Break" },
    {
      $setOnInsert: {
        schoolId: school._id,
        sessionId: session._id,
        title: "Winter Term Break",
        titleBn: "শীতকালীন ছুটি",
        type: "school",
        startDate: new Date(Date.now() + 26 * 86400000),
        endDate: new Date(Date.now() + 30 * 86400000),
      },
    },
    { upsert: true, new: true }
  );
}

async function main() {
  await connectDB();
  const passwordHash = await hashPassword("DemoPass#2026");

  // Super Admin (platform-scoped)
  const superAdmin = await IdentityUserModel.findOneAndUpdate(
    { email: "superadmin@schooldiary.edu.bd" },
    {
      $setOnInsert: {
        email: "superadmin@schooldiary.edu.bd",
        name: "Platform Super Admin",
        passwordHash,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );
  await MembershipModel.findOneAndUpdate(
    { userId: superAdmin._id, schoolId: null },
    { $set: { role: "SUPER_ADMIN", status: "ACTIVE" } },
    { upsert: true, new: true }
  );

  await seedSchool({
    code: "DIMS-01",
    name: "Dhaka Ideal Model School",
    nameBn: "ঢাকা আইডিয়াল মডেল স্কুল",
    adminEmail: "admin@dhakaideal.edu.bd",
    teacherEmail: "teacher@dhakaideal.edu.bd",
    accountantEmail: "accountant@dhakaideal.edu.bd",
    parentEmail: "parent@dhakaideal.edu.bd",
    studentEmail: "student@dhakaideal.edu.bd",
    passwordHash,
  });

  await seedSchool({
    code: "CPA-02",
    name: "Chattogram Port Academy",
    nameBn: "চট্টগ্রাম পোর্ট একাডেমি",
    adminEmail: "admin@ctgport.edu.bd",
    teacherEmail: "teacher@ctgport.edu.bd",
    accountantEmail: "accountant@ctgport.edu.bd",
    parentEmail: "parent@ctgport.edu.bd",
    studentEmail: "student@ctgport.edu.bd",
    passwordHash,
  });

  console.log("Seeded 2 isolated schools successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
