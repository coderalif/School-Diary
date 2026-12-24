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
  SchoolProfileModel,
} from "../src/modules/academics/models.ts";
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

  await createUserWithRole(params.adminEmail, `${params.name} Admin`, "SCHOOL_ADMIN");
  await createUserWithRole(params.accountantEmail, `${params.name} Accountant`, "ACCOUNTANT");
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
