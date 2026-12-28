import { connectDB } from "@/lib/db/mongoose";
import { formatBDTFromPaisa } from "@/lib/utils";
import { formatDateBD, toDhakaDateKey } from "@/lib/config/bd";
import { AuthError, requireSession } from "@/modules/identity/policy";
import {
  AcademicClassModel,
  AcademicSectionModel,
  AcademicSessionRecordModel,
  AcademicSubjectModel,
  HolidayModel,
  SchoolProfileModel,
} from "@/modules/academics/models";
import { DailyAttendanceModel } from "@/modules/attendance/models";
import {
  BillingInvoiceModel,
  FeeStructureModel,
  LedgerTransactionModel,
} from "@/modules/billing/models";
import { DiaryEntryModel } from "@/modules/diary/models";
import { ExamModel, MarkModel } from "@/modules/exams/models";
import { SchoolNoticeModel } from "@/modules/notices/models";
import {
  EnrollmentModel,
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";
import { RoutineSlotModel } from "@/modules/academics/routine-models";
import { type Evidence } from "@/modules/ai/agent";
import {
  assistantInputSchema,
  buildAssistantSystemPrompt,
  buildDeterministicAssistantFallback,
  classifyAssistantIntent,
  getFollowUpSuggestions,
  getSuggestedRoutesForRole,
  matchWorkflowHelp,
  validateAssistantOutput,
  type AssistantIntent,
  type SchoolAssistantResult,
} from "@/modules/ai/assistant-core";
import { completeWithGateway } from "@/modules/ai/gateway";
import { reserveAiQuota, writeAiAuditLog } from "@/modules/ai/quota";

async function gatherAuthorizedFacts(options: {
  role: string;
  userId: string;
  schoolId: string | null;
  linkedStudentIds: string[];
  requestedStudentId?: string;
  intents: AssistantIntent[];
}): Promise<Evidence[]> {
  const { role, userId, schoolId, linkedStudentIds, requestedStudentId, intents } = options;
  const facts: Evidence[] = [];
  let idx = 1;
  const pushFact = (text: string) => {
    if (facts.length < 12) {
      facts.push({ id: `E${idx++}`, text: text.slice(0, 700) });
    }
  };

  if (!schoolId || role === "SUPER_ADMIN") {
    const [schools, studentCount, teacherCount] = await Promise.all([
      SchoolProfileModel.find({}).select("code name isActive").lean<{ code: string; name: string; isActive?: boolean }[]>(),
      StudentProfileModel.countDocuments({ status: "ACTIVE" }),
      TeacherProfileModel.countDocuments({ employmentStatus: "ACTIVE" }),
    ]);
    pushFact(
      `Platform overview: ${schools.length} registered schools, ${studentCount} active students, ${teacherCount} active teachers.`
    );
    for (const sc of schools.slice(0, 4)) {
      pushFact(`School ${sc.code}: ${sc.name} (${sc.isActive ? "Active" : "Inactive"}).`);
    }
    return facts;
  }

  const today = toDhakaDateKey();
  const wantsAll = intents.includes("overview");

  if (role === "SCHOOL_ADMIN") {
    const [
      studentCount,
      missingGuardianCount,
      teacherCount,
      activeSession,
      todayAtt,
      classes,
      sections,
      invoices,
      pendingTxns,
      exams,
      notices,
      holidays,
    ] = await Promise.all([
      StudentProfileModel.countDocuments({ schoolId, status: "ACTIVE" }),
      StudentProfileModel.countDocuments({
        schoolId,
        status: "ACTIVE",
        $or: [{ guardianIds: { $exists: false } }, { guardianIds: { $size: 0 } }],
      }),
      TeacherProfileModel.countDocuments({ schoolId, employmentStatus: "ACTIVE" }),
      AcademicSessionRecordModel.findOne({ schoolId, isActive: true }).select("name").lean<{ name: string } | null>(),
      DailyAttendanceModel.find({ schoolId, dateKey: today }).select("classId sectionId status").lean<{ classId: unknown; sectionId: unknown; status: string }[]>(),
      AcademicClassModel.find({ schoolId }).select("_id name").lean<{ _id: unknown; name: string }[]>(),
      AcademicSectionModel.find({ schoolId }).select("_id classId name").lean<{ _id: unknown; classId: unknown; name: string }[]>(),
      BillingInvoiceModel.find({ schoolId, status: { $ne: "CANCELLED" } }).select("totalPaisa paidPaisa status").lean<{ totalPaisa: number; paidPaisa: number; status: string }[]>(),
      LedgerTransactionModel.countDocuments({ schoolId, approvalStatus: "PENDING" }),
      ExamModel.find({ schoolId }).sort({ startDate: 1 }).limit(4).select("name startDate isPublished").lean<{ name: string; startDate: Date; isPublished: boolean }[]>(),
      SchoolNoticeModel.find({ schoolId }).sort({ publishedAt: -1 }).limit(4).select("title audience publishedAt").lean<{ title: string; audience: string; publishedAt: Date }[]>(),
      HolidayModel.find({ schoolId, endDate: { $gte: new Date() } }).sort({ startDate: 1 }).limit(3).select("title startDate endDate").lean<{ title: string; startDate: Date; endDate: Date }[]>(),
    ]);

    const presentToday = todayAtt.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
    const markedSections = new Set(todayAtt.map((a) => String(a.sectionId)));
    const classNameMap = new Map(classes.map((c) => [String(c._id), c.name]));
    const unmarkedSections = sections
      .filter((s) => !markedSections.has(String(s._id)))
      .map((s) => `${classNameMap.get(String(s.classId)) ?? "Class"} ${s.name}`);

    pushFact(
      `School overview: ${studentCount} active students, ${teacherCount} active teachers, ${classes.length} classes, ${sections.length} sections${activeSession ? ` (active session: ${activeSession.name})` : ""}.`
    );
    if (missingGuardianCount > 0) {
      pushFact(
        `Incomplete student records: ${missingGuardianCount} active students do not have a linked guardian profile yet.`
      );
    }
    pushFact(
      `Attendance on ${formatDateBD(today)}: ${presentToday}/${todayAtt.length} marked present or late.`
    );
    if (unmarkedSections.length > 0) {
      pushFact(
        `Sections without roll call on ${formatDateBD(today)}: ${unmarkedSections.slice(0, 6).join(", ")}.`
      );
    }

    const billed = invoices.reduce((s, i) => s + i.totalPaisa, 0);
    const collected = invoices.reduce((s, i) => s + i.paidPaisa, 0);
    pushFact(
      `BDT Fee Ledger: ${formatBDTFromPaisa(collected)} collected out of ${formatBDTFromPaisa(billed)}; ${pendingTxns} payments awaiting accountant review.`
    );

    if (exams.length > 0 && (wantsAll || intents.includes("exams") || intents.includes("notices"))) {
      pushFact(
        `Exams: ${exams.map((e) => `${e.name} (${e.isPublished ? "Published" : "Draft"})`).join("; ")}.`
      );
      const publishedExam = exams.find((e) => e.isPublished) as ({ _id?: unknown; name: string } | undefined);
      if (publishedExam?._id) {
        const markSample = await MarkModel.find({ schoolId, examId: publishedExam._id })
          .limit(100)
          .select("obtainedMarks maxMarks gradePoint isAbsent")
          .lean<{ obtainedMarks: number; maxMarks: number; gradePoint: number; isAbsent: boolean }[]>();
        if (markSample.length > 0) {
          const presentMarks = markSample.filter((m) => !m.isAbsent);
          const passCount = presentMarks.filter((m) => m.gradePoint > 0).length;
          const avgPct =
            presentMarks.length > 0
              ? Math.round(
                  (presentMarks.reduce((s, m) => s + (m.maxMarks > 0 ? (m.obtainedMarks / m.maxMarks) * 100 : 0), 0) /
                    presentMarks.length)
                )
              : 0;
          pushFact(
            `${publishedExam.name} analytics (${markSample.length} graded entries): ${avgPct}% average score, ${passCount}/${markSample.length} passing.`
          );
        }
      }
    }
    if (notices.length > 0 && (wantsAll || intents.includes("notices") || intents.includes("draft"))) {
      pushFact(
        `Recent notices: ${notices.map((n) => `"${n.title}" [${n.audience}]`).join("; ")}.`
      );
    }
    if (holidays.length > 0) {
      pushFact(
        `Upcoming holidays: ${holidays.map((h) => `${h.title} (${formatDateBD(h.startDate)})`).join("; ")}.`
      );
    }
    return facts;
  }

  if (role === "ACCOUNTANT") {
    const [invoices, feeStructureCount, pendingTxns, recentTxns] = await Promise.all([
      BillingInvoiceModel.find({ schoolId, status: { $ne: "CANCELLED" } })
        .select("invoiceNumber totalPaisa paidPaisa status dueDate")
        .lean(),
      FeeStructureModel.countDocuments({ schoolId }),
      LedgerTransactionModel.countDocuments({ schoolId, approvalStatus: "PENDING" }),
      LedgerTransactionModel.find({ schoolId }).sort({ paidAt: -1 }).limit(5).select("receiptNumber amountPaisa method approvalStatus").lean(),
    ]);

    const billed = invoices.reduce((s, i) => s + i.totalPaisa, 0);
    const collected = invoices.reduce((s, i) => s + i.paidPaisa, 0);
    const due = Math.max(0, billed - collected);
    const unpaid = invoices.filter((i) => i.status === "UNPAID" || i.status === "PARTIAL");

    pushFact(
      `Fee collection totals: ${formatBDTFromPaisa(collected)} collected, ${formatBDTFromPaisa(due)} outstanding across ${invoices.length} invoices (${feeStructureCount} configured fee structures).`
    );
    pushFact(
      `Approval queue: ${pendingTxns} Cash/Bank-slip payments pending review; ${unpaid.length} unpaid or partial invoices.`
    );
    for (const txn of recentTxns.slice(0, 3)) {
      pushFact(
        `Transaction ${txn.receiptNumber}: ${formatBDTFromPaisa(txn.amountPaisa)} via ${txn.method} (${txn.approvalStatus}).`
      );
    }
    return facts;
  }

  if (role === "TEACHER") {
    const teacher = await TeacherProfileModel.findOne({ schoolId, userId }).select("_id name").lean();
    if (!teacher) return facts;

    const assignments = await TeacherAssignmentModel.find({ schoolId, teacherId: teacher._id })
      .select("classId sectionId subjectId")
      .lean();
    if (assignments.length === 0) {
      pushFact("No class/section assignments are currently linked to your teacher profile.");
      return facts;
    }

    const scopeFilters = assignments.map((a) => ({ classId: a.classId, sectionId: a.sectionId }));
    const [classes, sections, subjects, attToday, diaryRows, routineSlots, exams] = await Promise.all([
      AcademicClassModel.find({ schoolId }).select("_id name").lean(),
      AcademicSectionModel.find({ schoolId }).select("_id name").lean(),
      AcademicSubjectModel.find({ schoolId }).select("_id name").lean(),
      DailyAttendanceModel.find({ schoolId, dateKey: today, $or: scopeFilters }).select("status classId sectionId").lean(),
      DiaryEntryModel.find({ schoolId, $or: scopeFilters }).sort({ dateKey: -1 }).limit(6).select("title homework dateKey dueDate subjectId").lean(),
      RoutineSlotModel.find({ schoolId, teacherId: teacher._id }).sort({ dayOfWeek: 1, periodNo: 1 }).limit(6).select("dayOfWeek periodNo startTime endTime roomNo subjectId").lean(),
      ExamModel.find({ schoolId }).sort({ startDate: 1 }).limit(3).select("name startDate isPublished").lean(),
    ]);

    const classMap = new Map(classes.map((c) => [String(c._id), c.name]));
    const sectionMap = new Map(sections.map((s) => [String(s._id), s.name]));
    const subjectMap = new Map(subjects.map((s) => [String(s._id), s.name]));

    pushFact(
      `Assigned classes: ${assignments
        .slice(0, 5)
        .map((a) => `${classMap.get(String(a.classId)) ?? "Class"} ${sectionMap.get(String(a.sectionId)) ?? ""} (${subjectMap.get(String(a.subjectId)) ?? "Subject"})`)
        .join("; ")}.`
    );

    const present = attToday.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
    const absent = attToday.filter((a) => a.status === "ABSENT").length;
    pushFact(
      `Assigned attendance on ${formatDateBD(today)}: ${present} present/late, ${absent} absent out of ${attToday.length} marked entries.`
    );
    const markedAssignedSections = new Set(attToday.map((a) => String(a.sectionId)));
    const unmarkedAssigned = assignments
      .filter((a) => !markedAssignedSections.has(String(a.sectionId)))
      .map((a) => `${classMap.get(String(a.classId)) ?? "Class"} ${sectionMap.get(String(a.sectionId)) ?? ""}`.trim());
    if (unmarkedAssigned.length > 0) {
      pushFact(
        `Pending roll call today (${formatDateBD(today)}): ${[...new Set(unmarkedAssigned)].slice(0, 5).join(", ")}.`
      );
    }

    for (const d of diaryRows.slice(0, 4)) {
      const sub = subjectMap.get(String(d.subjectId)) ?? "Subject";
      pushFact(
        `Diary (${formatDateBD(d.dateKey)} · ${sub}): "${d.title}"${d.homework ? ` | Homework: ${d.homework}` : ""}${d.dueDate ? ` (due ${formatDateBD(d.dueDate)})` : ""}.`
      );
    }

    if (routineSlots.length > 0 && (wantsAll || intents.includes("routine"))) {
      pushFact(
        `Routine slots: ${routineSlots
          .map((r) => `${r.dayOfWeek} P${r.periodNo} (${r.startTime}-${r.endTime}) ${subjectMap.get(String(r.subjectId)) ?? "Subject"} Room ${r.roomNo}`)
          .join("; ")}.`
      );
    }

    if (exams.length > 0 && (wantsAll || intents.includes("exams"))) {
      pushFact(
        `School exams: ${exams.map((e) => `${e.name} (${formatDateBD(e.startDate)}, ${e.isPublished ? "Published" : "Draft"})`).join("; ")}.`
      );
      const assignedClassIds = [...new Set(assignments.map((a) => a.classId))];
      const markSample = await MarkModel.find({
        schoolId,
        classId: { $in: assignedClassIds },
      })
        .sort({ updatedAt: -1 })
        .limit(60)
        .select("obtainedMarks maxMarks gradePoint isAbsent")
        .lean<{ obtainedMarks: number; maxMarks: number; gradePoint: number; isAbsent: boolean }[]>();
      if (markSample.length > 0) {
        const presentMarks = markSample.filter((m) => !m.isAbsent);
        const passCount = presentMarks.filter((m) => m.gradePoint > 0).length;
        const avgPct =
          presentMarks.length > 0
            ? Math.round(
                presentMarks.reduce((s, m) => s + (m.maxMarks > 0 ? (m.obtainedMarks / m.maxMarks) * 100 : 0), 0) /
                  presentMarks.length
              )
            : 0;
        pushFact(
          `Assigned classes exam summary (${markSample.length} entries): ${avgPct}% average score, ${passCount}/${markSample.length} passing.`
        );
      }
    }
    return facts;
  }

  // PARENT or STUDENT — strict server-enforced student ownership
  let targetStudentId: string | undefined;
  if (role === "STUDENT") {
    const own = await StudentProfileModel.findOne({ schoolId, userId }).select("_id").lean();
    if (!own) {
      throw new AuthError("Student profile not found.", 403, "OWNERSHIP_DENIED");
    }
    if (requestedStudentId && requestedStudentId !== String(own._id)) {
      throw new AuthError("Students can only query their own records.", 403, "OWNERSHIP_DENIED");
    }
    targetStudentId = String(own._id);
  } else if (role === "PARENT") {
    targetStudentId = requestedStudentId ?? linkedStudentIds[0];
    if (!targetStudentId || !linkedStudentIds.includes(targetStudentId)) {
      throw new AuthError("Parents can only access linked children records.", 403, "OWNERSHIP_DENIED");
    }
  } else {
    throw new AuthError("Unsupported role for School Assistant.", 403, "FORBIDDEN_ROLE");
  }

  const enrollment = await EnrollmentModel.findOne({
    schoolId,
    studentId: targetStudentId,
    status: "ACTIVE",
  })
    .select("classId sectionId rollNo")
    .lean();

  if (!enrollment) {
    pushFact("No active class enrollment was found for this student in the current session.");
    return facts;
  }

  const [
    classDoc,
    sectionDoc,
    subjects,
    diaryRows,
    attRows,
    publishedExams,
    routineSlots,
    notices,
    invoices,
  ] = await Promise.all([
    AcademicClassModel.findOne({ _id: enrollment.classId, schoolId }).select("name").lean(),
    AcademicSectionModel.findOne({ _id: enrollment.sectionId, schoolId }).select("name").lean(),
    AcademicSubjectModel.find({ schoolId, classId: enrollment.classId }).select("_id name").lean(),
    DiaryEntryModel.find({ schoolId, classId: enrollment.classId, sectionId: enrollment.sectionId })
      .sort({ dateKey: -1, dueDate: 1 })
      .limit(6)
      .select("title homework dateKey dueDate subjectId")
      .lean(),
    DailyAttendanceModel.find({ schoolId, studentId: targetStudentId })
      .sort({ dateKey: -1 })
      .limit(30)
      .select("dateKey status")
      .lean(),
    ExamModel.find({ schoolId, isPublished: true }).sort({ endDate: -1 }).limit(2).select("_id name").lean(),
    RoutineSlotModel.find({ schoolId, classId: enrollment.classId, sectionId: enrollment.sectionId })
      .sort({ dayOfWeek: 1, periodNo: 1 })
      .limit(6)
      .select("dayOfWeek periodNo startTime endTime subjectId roomNo")
      .lean(),
    SchoolNoticeModel.find({
      schoolId,
      $or: [
        { audience: "ALL" },
        { audience: role === "PARENT" ? "PARENT" : "STUDENT" },
        { audience: "CLASS", targetClassId: enrollment.classId },
      ],
    })
      .sort({ publishedAt: -1 })
      .limit(4)
      .select("title publishedAt")
      .lean(),
    role === "PARENT"
      ? BillingInvoiceModel.find({ schoolId, studentId: targetStudentId, status: { $ne: "CANCELLED" } })
          .select("invoiceNumber totalPaisa paidPaisa status dueDate")
          .lean()
      : Promise.resolve([]),
  ]);

  const subjectMap = new Map(subjects.map((s) => [String(s._id), s.name]));
  pushFact(
    `Active enrollment: ${classDoc?.name ?? "Class"} ${sectionDoc?.name ?? ""}, Roll ${enrollment.rollNo}.`
  );

  const presentCount = attRows.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const absentCount = attRows.filter((a) => a.status === "ABSENT").length;
  const attRate = attRows.length > 0 ? Math.round((presentCount / attRows.length) * 100) : 100;
  pushFact(
    `Recent attendance (${attRows.length} recorded days): ${presentCount} present/late (${attRate}%), ${absentCount} absent.`
  );
  if (attRows.length >= 4 && attRate < 75) {
    pushFact(
      `Attendance alert: recorded attendance is ${attRate}% (below 75%), so regular attendance review is recommended.`
    );
  }

  for (const d of diaryRows.slice(0, 4)) {
    const sub = subjectMap.get(String(d.subjectId)) ?? "Subject";
    pushFact(
      `Diary (${formatDateBD(d.dateKey)} · ${sub}): "${d.title}"${d.homework ? ` | Homework: ${d.homework}` : ""}${d.dueDate ? ` (due ${formatDateBD(d.dueDate)})` : ""}.`
    );
  }

  for (const exam of publishedExams) {
    const marks = await MarkModel.find({
      schoolId,
      examId: exam._id,
      studentId: targetStudentId,
    })
      .select("subjectId obtainedMarks maxMarks grade gradePoint isAbsent")
      .lean();
    if (marks.length > 0) {
      pushFact(
        `${exam.name} results: ${marks
          .map((m) => `${subjectMap.get(String(m.subjectId)) ?? "Subject"}: ${m.isAbsent ? "Absent" : `${m.obtainedMarks}/${m.maxMarks} (${m.grade})`}`)
          .join(", ")}.`
      );
    }
  }

  if (routineSlots.length > 0 && (wantsAll || intents.includes("routine"))) {
    pushFact(
      `Class routine: ${routineSlots
        .map((r) => `${r.dayOfWeek} P${r.periodNo} ${r.startTime}-${r.endTime} ${subjectMap.get(String(r.subjectId)) ?? "Subject"} Room ${r.roomNo}`)
        .join("; ")}.`
    );
  }

  if (notices.length > 0 && (wantsAll || intents.includes("notices"))) {
    pushFact(`Recent notices: ${notices.map((n) => `${n.title} (${formatDateBD(n.publishedAt)})`).join("; ")}.`);
  }

  if (role === "PARENT" && invoices.length > 0 && (wantsAll || intents.includes("billing"))) {
    const duePaisa = invoices.reduce((s, i) => s + Math.max(0, i.totalPaisa - i.paidPaisa), 0);
    pushFact(
      `Fee status: ${invoices.length} invoices total, outstanding due ${formatBDTFromPaisa(duePaisa)}.`
    );
  }

  return facts;
}

/**
 * Unified Role-Aware School Operating Assistant.
 * Supports English, Bangla, and Banglish queries across authorized school records only.
 */
export async function runSchoolAssistant(
  rawInput: unknown
): Promise<SchoolAssistantResult> {
  const startedAt = Date.now();
  const session = await requireSession();
  const parsed = assistantInputSchema.parse(rawInput);
  const intents = classifyAssistantIntent(parsed.question);

  await connectDB();

  // Verify ownership/scope BEFORE reserving AI quota or contacting any external LLM.
  const facts = await gatherAuthorizedFacts({
    role: session.role,
    userId: session.userId,
    schoolId: session.activeSchoolId ?? null,
    linkedStudentIds: session.linkedStudentIds,
    requestedStudentId: parsed.studentId,
    intents,
  });

  const generatedAt = new Date().toISOString();
  const routes = getSuggestedRoutesForRole(session.role, intents);
  const followUps = getFollowUpSuggestions(session.role, intents);
  const workflowHelp = intents.includes("troubleshoot")
    ? matchWorkflowHelp(parsed.question, session.role, parsed.currentPath)
    : [];
  const allowLiveCall =
    facts.length > 0 ||
    intents.includes("chat") ||
    intents.includes("troubleshoot") ||
    intents.includes("knowledge");

  let result: SchoolAssistantResult;
  if (!allowLiveCall) {
    result = {
      mode: "fallback",
      intents,
      evidence: [],
      generatedAt,
      output: buildDeterministicAssistantFallback({
        question: parsed.question,
        role: session.role,
        facts: [],
        intents,
        currentPath: parsed.currentPath,
      }),
    };
  } else {
    try {
      await reserveAiQuota(session.userId);
      const reply = await completeWithGateway(
        buildAssistantSystemPrompt(session.role),
        JSON.stringify({
          question: parsed.question,
          currentPath: parsed.currentPath,
          history: parsed.history ?? [],
          workflowHelp,
          facts,
        })
      );
      result = {
        mode: "live",
        provider: reply.provider,
        model: reply.model,
        intents,
        evidence: facts,
        generatedAt,
        output: validateAssistantOutput(reply.text, facts, routes, followUps),
      };
    } catch {
      result = {
        mode: "fallback",
        intents,
        evidence: facts,
        generatedAt,
        output: buildDeterministicAssistantFallback({
          question: parsed.question,
          role: session.role,
          facts,
          intents,
          currentPath: parsed.currentPath,
        }),
      };
    }
  }

  if (session.activeSchoolId) {
    await writeAiAuditLog({
      schoolId: session.activeSchoolId,
      actorUserId: session.userId,
      agentName: "school_assistant",
      mode: result.mode,
      provider: result.provider,
      model: result.model,
      durationMs: Date.now() - startedAt,
    });
  }

  return result;
}
