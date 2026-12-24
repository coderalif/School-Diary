import mongoose, { Schema, type InferSchemaType } from "mongoose";

export const ATTENDANCE_STATUSES = [
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

const dailyAttendanceSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    sectionId: { type: Schema.Types.ObjectId, ref: "AcademicSection", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true },
    // YYYY-MM-DD normalized in Asia/Dhaka so UTC offsets never create duplicate daily records.
    dateKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    status: { type: String, enum: ATTENDANCE_STATUSES, required: true },
    markedBy: { type: Schema.Types.ObjectId, ref: "IdentityUser", required: true },
    remarks: { type: String, trim: true, max: 200 },
  },
  { timestamps: true, collection: "daily_attendance" }
);

// Enforces strictly one attendance record per student per day in a school & session.
dailyAttendanceSchema.index(
  { schoolId: 1, sessionId: 1, studentId: 1, dateKey: 1 },
  { unique: true }
);
dailyAttendanceSchema.index({ schoolId: 1, sessionId: 1, classId: 1, sectionId: 1, dateKey: 1 });

export type DailyAttendanceDoc = InferSchemaType<typeof dailyAttendanceSchema>;

export const DailyAttendanceModel =
  mongoose.models.DailyAttendance ||
  mongoose.model("DailyAttendance", dailyAttendanceSchema);
