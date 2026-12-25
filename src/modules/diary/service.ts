import { connectDB } from "@/lib/db/mongoose";
import { AuthError, requirePermission } from "@/modules/identity/policy";
import { DiaryEntryModel } from "@/modules/diary/models";
import { createDiaryEntrySchema } from "@/modules/diary/schema";
import {
  EnrollmentModel,
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";

export const diaryService = {
  async listEntries(filter: {
    sessionId?: string;
    classId?: string;
    sectionId?: string;
    dateKey?: string;
  }) {
    const session = await requirePermission("read", "diary");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (filter.sessionId) query.sessionId = filter.sessionId;
    if (filter.dateKey) query.dateKey = filter.dateKey;

    if (session.role === "STUDENT" || session.role === "PARENT") {
      let targetStudentIds = session.linkedStudentIds;
      if (session.role === "STUDENT") {
        const own = await StudentProfileModel.findOne({
          schoolId,
          userId: session.userId,
        })
          .select("_id")
          .lean();
        targetStudentIds = own ? [String(own._id)] : [];
      }

      if (targetStudentIds.length === 0) return [];

      const enrollments = await EnrollmentModel.find({
        schoolId,
        studentId: { $in: targetStudentIds },
        status: "ACTIVE",
      })
        .select("classId sectionId")
        .lean();

      if (enrollments.length === 0) return [];
      query.$or = enrollments.map((e) => ({
        classId: e.classId,
        sectionId: e.sectionId,
      }));
    } else {
      if (filter.classId) query.classId = filter.classId;
      if (filter.sectionId) query.sectionId = filter.sectionId;
    }

    return DiaryEntryModel.find(query).sort({ dateKey: -1, createdAt: -1 }).limit(100).lean();
  },

  async createEntry(rawInput: unknown) {
    const session = await requirePermission("create", "diary");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = createDiaryEntrySchema.parse(rawInput);
    await connectDB();

    let teacherId: string | undefined;
    if (session.role === "TEACHER") {
      const teacher = await TeacherProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();
      if (!teacher) {
        throw new AuthError("Teacher profile not found.", 403, "FORBIDDEN_ROLE");
      }

      const assignment = await TeacherAssignmentModel.findOne({
        schoolId,
        sessionId: parsed.sessionId,
        teacherId: teacher._id,
        classId: parsed.classId,
        sectionId: parsed.sectionId,
        subjectId: parsed.subjectId,
      })
        .select("_id")
        .lean();

      if (!assignment) {
        throw new AuthError(
          "Teachers can only publish diary entries for assigned classes and subjects.",
          403,
          "FORBIDDEN_ASSIGNMENT"
        );
      }
      teacherId = String(teacher._id);
    } else {
      const firstTeacher = await TeacherProfileModel.findOne({ schoolId })
        .select("_id")
        .lean();
      teacherId = firstTeacher ? String(firstTeacher._id) : session.userId;
    }

    return DiaryEntryModel.create({
      ...parsed,
      schoolId,
      teacherId,
    });
  },

  async deleteEntry(id: string) {
    const session = await requirePermission("delete", "diary");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    return DiaryEntryModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },
};
