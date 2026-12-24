import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { BD_PHONE_REGEX } from "@/lib/utils";

export const STUDENT_STATUSES = [
  "APPLICANT",
  "ACTIVE",
  "PROMOTED",
  "TRANSFERRED",
  "ALUMNI",
] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];

const studentProfileSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "IdentityUser" },
    admissionNumber: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    photoUrl: { type: String, trim: true },
    address: { type: String, trim: true },
    addressBn: { type: String, trim: true },
    guardianIds: [{ type: Schema.Types.ObjectId, ref: "GuardianProfile" }],
    status: {
      type: String,
      enum: STUDENT_STATUSES,
      default: "ACTIVE",
      required: true,
    },
  },
  { timestamps: true, collection: "people_students" }
);

studentProfileSchema.index({ schoolId: 1, admissionNumber: 1 }, { unique: true });
studentProfileSchema.index({ schoolId: 1, studentId: 1 }, { unique: true });
studentProfileSchema.index({ schoolId: 1, status: 1, name: 1 });

const enrollmentSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "AcademicSection", required: true },
    rollNo: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["ACTIVE", "PROMOTED", "TRANSFERRED", "COMPLETED"],
      default: "ACTIVE",
      required: true,
    },
  },
  { timestamps: true, collection: "enrollments" }
);

// Enforces unique roll number within a section for a given school & academic session.
enrollmentSchema.index(
  { schoolId: 1, sessionId: 1, classId: 1, sectionId: 1, rollNo: 1 },
  { unique: true }
);
// Ensures one enrollment per student per session while preserving historical sessions on promotion.
enrollmentSchema.index({ schoolId: 1, sessionId: 1, studentId: 1 }, { unique: true });

const guardianProfileSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "IdentityUser" },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    email: { type: String, lowercase: true, trim: true },
    relation: {
      type: String,
      enum: ["father", "mother", "guardian"],
      required: true,
    },
    occupation: { type: String, trim: true },
    studentIds: [{ type: Schema.Types.ObjectId, ref: "StudentProfile" }],
  },
  { timestamps: true, collection: "people_guardians" }
);

guardianProfileSchema.index({ schoolId: 1, phone: 1 });
guardianProfileSchema.index({ schoolId: 1, userId: 1 });

const teacherProfileSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "IdentityUser" },
    employeeId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    email: { type: String, lowercase: true, trim: true },
    qualification: { type: String, trim: true },
    designation: { type: String, default: "Assistant Teacher", trim: true },
    employmentStatus: {
      type: String,
      enum: ["ACTIVE", "ON_LEAVE", "RESIGNED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true, collection: "people_teachers" }
);

teacherProfileSchema.index({ schoolId: 1, employeeId: 1 }, { unique: true });

const teacherAssignmentSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    teacherId: { type: Schema.Types.ObjectId, ref: "TeacherProfile", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "AcademicSection", required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: "AcademicSubject", required: true },
    isClassTeacher: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "teacher_assignments" }
);

teacherAssignmentSchema.index(
  { schoolId: 1, sessionId: 1, teacherId: 1, classId: 1, sectionId: 1, subjectId: 1 },
  { unique: true }
);
teacherAssignmentSchema.index({ schoolId: 1, sessionId: 1, classId: 1, sectionId: 1 });

const staffProfileSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "IdentityUser" },
    employeeId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameBn: { type: String, trim: true },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [BD_PHONE_REGEX, "Phone must be a valid +880 Bangladesh number"],
    },
    department: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    employmentStatus: {
      type: String,
      enum: ["ACTIVE", "ON_LEAVE", "RESIGNED"],
      default: "ACTIVE",
    },
  },
  { timestamps: true, collection: "people_staff" }
);

staffProfileSchema.index({ schoolId: 1, employeeId: 1 }, { unique: true });

export type StudentProfileDoc = InferSchemaType<typeof studentProfileSchema>;
export type EnrollmentDoc = InferSchemaType<typeof enrollmentSchema>;
export type GuardianProfileDoc = InferSchemaType<typeof guardianProfileSchema>;
export type TeacherProfileDoc = InferSchemaType<typeof teacherProfileSchema>;
export type TeacherAssignmentDoc = InferSchemaType<typeof teacherAssignmentSchema>;
export type StaffProfileDoc = InferSchemaType<typeof staffProfileSchema>;

export const StudentProfileModel =
  mongoose.models.StudentProfile ||
  mongoose.model("StudentProfile", studentProfileSchema);
export const EnrollmentModel =
  mongoose.models.Enrollment || mongoose.model("Enrollment", enrollmentSchema);
export const GuardianProfileModel =
  mongoose.models.GuardianProfile ||
  mongoose.model("GuardianProfile", guardianProfileSchema);
export const TeacherProfileModel =
  mongoose.models.TeacherProfile ||
  mongoose.model("TeacherProfile", teacherProfileSchema);
export const TeacherAssignmentModel =
  mongoose.models.TeacherAssignment ||
  mongoose.model("TeacherAssignment", teacherAssignmentSchema);
export const StaffProfileModel =
  mongoose.models.StaffProfile || mongoose.model("StaffProfile", staffProfileSchema);
