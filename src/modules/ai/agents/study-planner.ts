import { z } from "zod";
import { connectDB } from "@/lib/db/mongoose";
import { formatDateBD } from "@/lib/config/bd";
import { AuthError, requireSession } from "@/modules/identity/policy";
import { DailyAttendanceModel } from "@/modules/attendance/models";
import { DiaryEntryModel } from "@/modules/diary/models";
import { ExamModel, MarkModel } from "@/modules/exams/models";
import { EnrollmentModel, StudentProfileModel } from "@/modules/people/models";
import { runBoundedAgent, type AgentRunResult, type Evidence } from "@/modules/ai/agent";
import { completeWithGateway } from "@/modules/ai/gateway";
import { reserveAiQuota, writeAiAuditLog } from "@/modules/ai/quota";

export const studyPlannerInputSchema = z.object({
  studentId: z.string().trim().optional(),
});

/**
 * Core 2: Study Planner & Parent Progress Agent.
 * Strictly enforces STUDENT (self) and PARENT (linked children) ownership before reading or calling AI.
 */
export async function runStudyPlannerAgent(
  rawInput: unknown
): Promise<AgentRunResult> {
  const startedAt = Date.now();
  const session = await requireSession();

  if (session.role !== "STUDENT" && session.role !== "PARENT") {
    throw new AuthError(
      "Only Students and Parents can generate a weekly study plan.",
      403,
      "FORBIDDEN_ROLE"
    );
  }

  const schoolId = session.activeSchoolId;
  if (!schoolId) {
    throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
  }

  const parsed = studyPlannerInputSchema.parse(rawInput);
  await connectDB();

  let targetStudentId: string | undefined;

  if (session.role === "STUDENT") {
    const own = await StudentProfileModel.findOne({
      schoolId,
      userId: session.userId,
    })
      .select("_id")
      .lean();
    if (!own) {
      throw new AuthError("Student profile not found.", 403, "OWNERSHIP_DENIED");
    }
    if (parsed.studentId && parsed.studentId !== String(own._id)) {
      throw new AuthError(
        "Students can only generate study plans for themselves.",
        403,
        "OWNERSHIP_DENIED"
      );
    }
    targetStudentId = String(own._id);
  } else {
    targetStudentId = parsed.studentId ?? session.linkedStudentIds[0];
    if (!targetStudentId || !session.linkedStudentIds.includes(targetStudentId)) {
      throw new AuthError(
        "Parents can only access study plans for linked children.",
        403,
        "OWNERSHIP_DENIED"
      );
    }
  }

  await reserveAiQuota(session.userId);

  const readFacts = async (): Promise<Evidence[]> => {
    const enrollment = await EnrollmentModel.findOne({
      schoolId,
      studentId: targetStudentId,
      status: "ACTIVE",
    })
      .select("classId sectionId sessionId")
      .lean();

    if (!enrollment) return [];

    const [diaryRows, attRows, publishedExams] = await Promise.all([
      DiaryEntryModel.find({
        schoolId,
        classId: enrollment.classId,
        sectionId: enrollment.sectionId,
      })
        .sort({ dueDate: 1, dateKey: -1 })
        .limit(8)
        .select("title homework dueDate dateKey")
        .lean(),
      DailyAttendanceModel.find({
        schoolId,
        studentId: targetStudentId,
      })
        .select("status")
        .lean(),
      ExamModel.find({ schoolId, isPublished: true })
        .sort({ startDate: -1 })
        .limit(2)
        .select("_id name")
        .lean(),
    ]);

    const facts: Evidence[] = [];
    let idx = 1;

    // Sort homework deterministically by earliest dueDate first
    const withHomework = diaryRows
      .filter((d) => Boolean(d.homework))
      .sort((a, b) => {
        const ta = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });

    for (const item of withHomework.slice(0, 6)) {
      const dueStr = item.dueDate ? formatDateBD(item.dueDate) : "No due date";
      facts.push({
        id: `E${idx++}`,
        text: `Assignment "${item.title}": ${item.homework} (Due: ${dueStr}).`,
      });
    }

    if (attRows.length > 0) {
      const presentCount = attRows.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;
      facts.push({
        id: `E${idx++}`,
        text: `Recent attendance record: ${presentCount} of ${attRows.length} school days present.`,
      });
    }

    if (publishedExams.length > 0) {
      const latestExam = publishedExams[0];
      const marks = await MarkModel.find({
        schoolId,
        examId: latestExam._id,
        studentId: targetStudentId,
      })
        .select("grade gradePoint")
        .lean();

      if (marks.length > 0) {
        const avgGp =
          Math.round(
            (marks.reduce((s, m) => s + m.gradePoint, 0) / marks.length) * 100
          ) / 100;
        facts.push({
          id: `E${idx++}`,
          text: `Published exam "${latestExam.name}": ${marks.length} subjects graded, average GP ${avgGp.toFixed(2)}.`,
        });
      }
    }

    return facts;
  };

  const result = await runBoundedAgent({
    task: "Create a deadline-prioritized weekly study checklist and encouraging parent-friendly progress summary from the supplied assignments, attendance, and published exam facts. Do not invent due dates or diagnose learning ability.",
    read: readFacts,
    complete: (sys, data) => completeWithGateway(sys, data),
  });

  await writeAiAuditLog({
    schoolId,
    actorUserId: session.userId,
    agentName: "study_planner",
    mode: result.mode,
    provider: result.provider,
    model: result.model,
    durationMs: Date.now() - startedAt,
  });

  return result;
}
