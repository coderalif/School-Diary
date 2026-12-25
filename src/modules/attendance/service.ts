import { connectDB } from "@/lib/db/mongoose";
import { AuthError, requirePermission } from "@/modules/identity/policy";
import {
  EnrollmentModel,
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";
import { DailyAttendanceModel } from "@/modules/attendance/models";
import { markAttendanceSchema } from "@/modules/attendance/schema";

async function assertTeacherAssignedToSection(
  schoolId: string,
  userId: string,
  sessionId: string,
  classId: string,
  sectionId: string
): Promise<void> {
  const teacher = await TeacherProfileModel.findOne({ schoolId, userId })
    .select("_id")
    .lean();
  if (!teacher) {
    throw new AuthError("Teacher profile not found.", 403, "FORBIDDEN_ROLE");
  }

  const assignment = await TeacherAssignmentModel.findOne({
    schoolId,
    sessionId,
    teacherId: teacher._id,
    classId,
    sectionId,
  })
    .select("_id")
    .lean();

  if (!assignment) {
    throw new AuthError(
      "Teachers can only mark attendance for assigned classes and sections.",
      403,
      "FORBIDDEN_ASSIGNMENT"
    );
  }
}

export const attendanceService = {
  async listAttendance(filter: {
    sessionId?: string;
    classId?: string;
    sectionId?: string;
    dateKey?: string;
    studentId?: string;
  }) {
    const session = await requirePermission("read", "attendance");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (filter.sessionId) query.sessionId = filter.sessionId;
    if (filter.classId) query.classId = filter.classId;
    if (filter.sectionId) query.sectionId = filter.sectionId;
    if (filter.dateKey) query.dateKey = filter.dateKey;

    if (session.role === "PARENT") {
      if (filter.studentId && !session.linkedStudentIds.includes(filter.studentId)) {
        throw new AuthError("Parents can only view linked children's attendance.", 403, "OWNERSHIP_DENIED");
      }
      query.studentId = filter.studentId
        ? filter.studentId
        : { $in: session.linkedStudentIds };
    } else if (session.role === "STUDENT") {
      const ownStudent = await StudentProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();
      if (!ownStudent) return [];
      query.studentId = ownStudent._id;
    } else if (session.role === "TEACHER" && filter.sessionId && filter.classId && filter.sectionId) {
      await assertTeacherAssignedToSection(
        schoolId,
        session.userId,
        filter.sessionId,
        filter.classId,
        filter.sectionId
      );
    }

    return DailyAttendanceModel.find(query).sort({ dateKey: -1 }).limit(200).lean();
  },

  async markClassAttendance(rawInput: unknown) {
    const session = await requirePermission("create", "attendance");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = markAttendanceSchema.parse(rawInput);
    await connectDB();

    if (session.role === "TEACHER") {
      await assertTeacherAssignedToSection(
        schoolId,
        session.userId,
        parsed.sessionId,
        parsed.classId,
        parsed.sectionId
      );
    }

    // Verify all submitted students are actually enrolled in this school/session/class/section.
    const studentIds = parsed.entries.map((e) => e.studentId);
    const validEnrollments = await EnrollmentModel.find({
      schoolId,
      sessionId: parsed.sessionId,
      classId: parsed.classId,
      sectionId: parsed.sectionId,
      studentId: { $in: studentIds },
    })
      .select("studentId")
      .lean();

    const validSet = new Set(validEnrollments.map((e) => String(e.studentId)));
    const filteredEntries = parsed.entries.filter((e) => validSet.has(e.studentId));
    if (filteredEntries.length === 0) {
      return { modifiedCount: 0, upsertedCount: 0 };
    }

    const ops = filteredEntries.map((entry) => ({
      updateOne: {
        filter: {
          schoolId,
          sessionId: parsed.sessionId,
          studentId: entry.studentId,
          dateKey: parsed.dateKey,
        },
        update: {
          $set: {
            classId: parsed.classId,
            sectionId: parsed.sectionId,
            status: entry.status,
            remarks: entry.remarks,
            markedBy: session.userId,
          },
        },
        upsert: true,
      },
    }));

    const result = await DailyAttendanceModel.bulkWrite(ops);
    return {
      modifiedCount: result.modifiedCount,
      upsertedCount: result.upsertedCount,
    };
  },
};
