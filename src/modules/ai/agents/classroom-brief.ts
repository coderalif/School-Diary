import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { formatDateBD, toDhakaDateKey } from "@/lib/config/bd";
import { AuthError, requireSession } from "@/modules/identity/policy";
import { AcademicSubjectModel } from "@/modules/academics/models";
import { DailyAttendanceModel } from "@/modules/attendance/models";
import { DiaryEntryModel } from "@/modules/diary/models";
import {
  EnrollmentModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";
import { runBoundedAgent, type AgentRunResult, type Evidence } from "@/modules/ai/agent";
import { completeWithGateway } from "@/modules/ai/gateway";
import { reserveAiQuota, writeAiAuditLog } from "@/modules/ai/quota";

export const classroomBriefInputSchema = z.object({
  classId: z.string().trim().min(1, "classId is required"),
  sectionId: z.string().trim().min(1, "sectionId is required"),
  dateKey: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "dateKey must be YYYY-MM-DD")
    .optional(),
});

/**
 * Core 1: Teacher Diary & Classroom Brief Agent.
 * Supplies aggregate attendance counts, diary topics, and missing subjects only—zero student PII.
 */
export async function runClassroomBriefAgent(
  rawInput: unknown
): Promise<AgentRunResult> {
  const startedAt = Date.now();
  const session = await requireSession();

  if (session.role !== "TEACHER" && session.role !== "SCHOOL_ADMIN") {
    throw new AuthError(
      "Only Teachers and School Admins can generate classroom briefs.",
      403,
      "FORBIDDEN_ROLE"
    );
  }

  const schoolId = session.activeSchoolId;
  if (!schoolId) {
    throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
  }

  const parsed = classroomBriefInputSchema.parse(rawInput);
  const dateKey = parsed.dateKey ?? toDhakaDateKey();
  await connectDB();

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
      teacherId: teacher._id,
      classId: parsed.classId,
      sectionId: parsed.sectionId,
    })
      .select("_id")
      .lean();

    if (!assigned) {
      throw new AuthError(
        "Teachers can only generate briefs for assigned classes and sections.",
        403,
        "FORBIDDEN_ASSIGNMENT"
      );
    }
  }

  await reserveAiQuota(session.userId);

  const readFacts = async (): Promise<Evidence[]> => {
    const [totalEnrolled, attendanceRows, diaryRows, subjects] = await Promise.all([
      EnrollmentModel.countDocuments({
        schoolId,
        classId: parsed.classId,
        sectionId: parsed.sectionId,
        status: "ACTIVE",
      }),
      DailyAttendanceModel.find({
        schoolId,
        classId: parsed.classId,
        sectionId: parsed.sectionId,
        dateKey,
      })
        .select("status")
        .lean(),
      DiaryEntryModel.find({
        schoolId,
        classId: parsed.classId,
        sectionId: parsed.sectionId,
        dateKey,
      })
        .select("title homework dueDate subjectId")
        .lean(),
      AcademicSubjectModel.find({ schoolId, classId: parsed.classId })
        .select("name code")
        .lean(),
    ]);

    if (totalEnrolled === 0 && attendanceRows.length === 0 && diaryRows.length === 0) {
      return [];
    }

    const facts: Evidence[] = [];
    let idx = 1;

    if (attendanceRows.length > 0 || totalEnrolled > 0) {
      const present = attendanceRows.filter((r) => r.status === "PRESENT").length;
      const late = attendanceRows.filter((r) => r.status === "LATE").length;
      const absent = attendanceRows.filter((r) => r.status === "ABSENT").length;
      facts.push({
        id: `E${idx++}`,
        text: `Attendance on ${formatDateBD(dateKey)}: ${present} present, ${late} late, ${absent} absent out of ${totalEnrolled} active students.`,
      });
    }

    const subjectNameById = new Map(
      subjects.map((s) => [String(s._id), s.name])
    );
    const coveredSubjectIds = new Set<string>();

    for (const d of diaryRows) {
      coveredSubjectIds.add(String(d.subjectId));
      const subName = subjectNameById.get(String(d.subjectId)) ?? "Subject";
      const dueStr = d.dueDate ? ` (due ${formatDateBD(d.dueDate)})` : "";
      facts.push({
        id: `E${idx++}`,
        text: `${subName} diary topic: "${d.title}"${d.homework ? ` | Homework: ${d.homework}${dueStr}` : ""}.`,
      });
    }

    const missingSubjects = subjects
      .filter((s) => !coveredSubjectIds.has(String(s._id)))
      .map((s) => s.name);

    if (missingSubjects.length > 0) {
      facts.push({
        id: `E${idx++}`,
        text: `Missing diary/homework entries for: ${missingSubjects.slice(0, 5).join(", ")}.`,
      });
    }

    return facts;
  };

  const result = await runBoundedAgent({
    task: "Summarize today's classroom attendance and diary status, highlight missing subject entries, and draft a concise bilingual-ready (English/Bangla) daily diary note for the teacher to review. Do not invent topics or student names.",
    read: readFacts,
    complete: (sys, data) => completeWithGateway(sys, data),
  });

  await writeAiAuditLog({
    schoolId,
    actorUserId: session.userId,
    agentName: "classroom_brief",
    mode: result.mode,
    provider: result.provider,
    model: result.model,
    durationMs: Date.now() - startedAt,
  });

  return result;
}
