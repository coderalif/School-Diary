import { connectDB } from "@/lib/db/mongoose";
import { ConflictError } from "@/lib/http";
import { AuthError, requirePermission } from "@/modules/identity/policy";
import { ExamModel, MarkModel } from "@/modules/exams/models";
import {
  computeOverallGPA,
  computeSubjectGrade,
  type GradingRule,
} from "@/modules/exams/grading";
import { createExamSchema, enterMarksSchema } from "@/modules/exams/schema";
import {
  EnrollmentModel,
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";

export const examsService = {
  async listExams(sessionId?: string) {
    const session = await requirePermission("read", "exam");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (sessionId) query.sessionId = sessionId;
    if (session.role === "STUDENT" || session.role === "PARENT") {
      query.isPublished = true;
    }

    return ExamModel.find(query).sort({ startDate: -1 }).limit(100).lean();
  },

  async createExam(rawInput: unknown) {
    const session = await requirePermission("create", "exam");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = createExamSchema.parse(rawInput);
    await connectDB();
    return ExamModel.create({ ...parsed, schoolId, isPublished: false });
  },

  async setPublishState(examId: string, isPublished: boolean) {
    const session = await requirePermission("publish", "exam");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    return ExamModel.findOneAndUpdate(
      { _id: examId, schoolId },
      { $set: { isPublished } },
      { new: true }
    ).lean();
  },

  async enterMarks(rawInput: unknown) {
    const session = await requirePermission("create", "mark");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = enterMarksSchema.parse(rawInput);
    await connectDB();

    const exam = await ExamModel.findOne({ _id: parsed.examId, schoolId }).lean();
    if (!exam) {
      throw new AuthError("Exam not found.", 403, "NOT_FOUND");
    }
    if (exam.isPublished) {
      throw new ConflictError(
        "Marks are locked because this exam has already been published. Ask School Admin to unlock.",
        "EXAM_PUBLISHED_LOCKED"
      );
    }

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

      const assigned = await TeacherAssignmentModel.findOne({
        schoolId,
        sessionId: parsed.sessionId,
        teacherId: teacher._id,
        classId: parsed.classId,
        subjectId: parsed.subjectId,
      })
        .select("_id")
        .lean();

      if (!assigned) {
        throw new AuthError(
          "Teachers can only enter marks for assigned classes and subjects.",
          403,
          "FORBIDDEN_ASSIGNMENT"
        );
      }
    }

    const gradingScale = (exam.gradingScale ?? []) as GradingRule[];
    const ops = parsed.entries.map((entry) => {
      const computed = computeSubjectGrade(
        entry.obtainedMarks,
        parsed.maxMarks,
        parsed.passMarks,
        entry.isAbsent,
        gradingScale
      );

      return {
        updateOne: {
          filter: {
            schoolId,
            examId: parsed.examId,
            subjectId: parsed.subjectId,
            studentId: entry.studentId,
          },
          update: {
            $set: {
              sessionId: parsed.sessionId,
              classId: parsed.classId,
              obtainedMarks: entry.obtainedMarks,
              maxMarks: parsed.maxMarks,
              passMarks: parsed.passMarks,
              grade: computed.grade,
              gradePoint: computed.gradePoint,
              isAbsent: entry.isAbsent,
              enteredBy: session.userId,
            },
          },
          upsert: true,
        },
      };
    });

    const result = await MarkModel.bulkWrite(ops);
    return { modifiedCount: result.modifiedCount, upsertedCount: result.upsertedCount };
  },

  async getReportCard(examId: string, requestedStudentId?: string) {
    const session = await requirePermission("read", "mark");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    let targetStudentId = requestedStudentId;

    if (session.role === "STUDENT") {
      const own = await StudentProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();
      if (!own) return null;
      if (targetStudentId && targetStudentId !== String(own._id)) {
        throw new AuthError("Students can only view their own report card.", 403, "OWNERSHIP_DENIED");
      }
      targetStudentId = String(own._id);
    } else if (session.role === "PARENT") {
      if (!targetStudentId) {
        targetStudentId = session.linkedStudentIds[0];
      }
      if (!targetStudentId || !session.linkedStudentIds.includes(targetStudentId)) {
        throw new AuthError(
          "Parents can only view report cards of linked children.",
          403,
          "OWNERSHIP_DENIED"
        );
      }
    }

    if (!targetStudentId) {
      throw new AuthError("studentId is required.", 403, "MISSING_STUDENT");
    }

    const exam = await ExamModel.findOne({ _id: examId, schoolId }).lean();
    if (!exam) return null;
    if (
      (session.role === "STUDENT" || session.role === "PARENT") &&
      !exam.isPublished
    ) {
      throw new AuthError("Exam results have not been published yet.", 403, "UNPUBLISHED_RESULT");
    }

    const [student, marks, enrollment] = await Promise.all([
      StudentProfileModel.findOne({ _id: targetStudentId, schoolId }).lean(),
      MarkModel.find({ schoolId, examId, studentId: targetStudentId }).lean(),
      EnrollmentModel.findOne({
        schoolId,
        sessionId: exam.sessionId,
        studentId: targetStudentId,
      }).lean(),
    ]);

    if (!student) return null;

    const scale = (exam.gradingScale ?? []) as GradingRule[];
    const subjectResults = marks.map((m) =>
      computeSubjectGrade(m.obtainedMarks, m.maxMarks, m.passMarks, m.isAbsent, scale)
    );
    const gpa = computeOverallGPA(subjectResults);

    return {
      exam: { _id: exam._id, name: exam.name, examType: exam.examType, isPublished: exam.isPublished },
      student: {
        _id: student._id,
        name: student.name,
        nameBn: student.nameBn,
        studentId: student.studentId,
        rollNo: enrollment?.rollNo,
      },
      marks,
      gpa,
      passedAll: subjectResults.every((r) => r.passed),
    };
  },
};
