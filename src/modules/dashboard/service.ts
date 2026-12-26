import { connectDB } from "@/lib/db/mongoose";
import { formatBDTFromPaisa } from "@/lib/utils";
import { SchoolProfileModel } from "@/modules/academics/models";
import { MembershipModel } from "@/modules/identity/models";
import { requireSession } from "@/modules/identity/policy";
import { DailyAttendanceModel } from "@/modules/attendance/models";
import { toDhakaDateKey } from "@/modules/attendance/schema";
import { BillingInvoiceModel, LedgerTransactionModel } from "@/modules/billing/models";
import { DiaryEntryModel } from "@/modules/diary/models";
import { ExamModel } from "@/modules/exams/models";
import { SchoolNoticeModel } from "@/modules/notices/models";
import {
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";

export interface KpiCardData {
  label: string;
  value: string;
  helper: string;
}

export interface PlatformSchoolSummary {
  id: string;
  code: string;
  name: string;
  nameBn?: string;
  isActive: boolean;
}

export const dashboardService = {
  async getOverview(): Promise<{
    role: string;
    kpis: KpiCardData[];
    schools?: PlatformSchoolSummary[];
  }> {
    const session = await requireSession();
    const schoolId = session.activeSchoolId;
    await connectDB();

    if (!schoolId) {
      const [schools, totalStudents, totalTeachers, totalMemberships] = await Promise.all([
        SchoolProfileModel.find({})
          .select("code name nameBn isActive")
          .sort({ createdAt: 1 })
          .lean<{ _id: unknown; code: string; name: string; nameBn?: string; isActive?: boolean }[]>(),
        StudentProfileModel.countDocuments({ status: "ACTIVE" }),
        TeacherProfileModel.countDocuments({ employmentStatus: "ACTIVE" }),
        MembershipModel.countDocuments({ status: "ACTIVE" }),
      ]);

      return {
        role: session.role,
        kpis: [
          {
            label: "Registered Schools",
            value: String(schools.length),
            helper: "Active multi-tenant schools",
          },
          {
            label: "Platform Students",
            value: String(totalStudents),
            helper: "Across all active schools",
          },
          {
            label: "Platform Teachers",
            value: String(totalTeachers),
            helper: "Active faculty accounts",
          },
          {
            label: "Active Memberships",
            value: String(totalMemberships),
            helper: "Platform & school roles",
          },
        ],
        schools: schools.map((s) => ({
          id: String(s._id),
          code: s.code,
          name: s.name,
          nameBn: s.nameBn ?? undefined,
          isActive: Boolean(s.isActive),
        })),
      };
    }

    const today = toDhakaDateKey();

    if (session.role === "SCHOOL_ADMIN" || session.role === "SUPER_ADMIN") {
      const [
        activeStudents,
        activeTeachers,
        todayTotalAtt,
        todayPresentAtt,
        invoices,
        noticesCount,
      ] = await Promise.all([
        StudentProfileModel.countDocuments({ schoolId, status: "ACTIVE" }),
        TeacherProfileModel.countDocuments({ schoolId, employmentStatus: "ACTIVE" }),
        DailyAttendanceModel.countDocuments({ schoolId, dateKey: today }),
        DailyAttendanceModel.countDocuments({
          schoolId,
          dateKey: today,
          status: { $in: ["PRESENT", "LATE"] },
        }),
        BillingInvoiceModel.find({ schoolId, status: { $ne: "CANCELLED" } })
          .select("totalPaisa paidPaisa")
          .lean(),
        SchoolNoticeModel.countDocuments({ schoolId }),
      ]);

      const attPct =
        todayTotalAtt > 0 ? `${Math.round((todayPresentAtt / todayTotalAtt) * 100)}%` : "—";
      const collectedPaisa = invoices.reduce((s, i) => s + i.paidPaisa, 0);
      const duePaisa = invoices.reduce(
        (s, i) => s + Math.max(0, i.totalPaisa - i.paidPaisa),
        0
      );

      return {
        role: session.role,
        kpis: [
          { label: "Active Students", value: String(activeStudents), helper: "Enrolled in school" },
          { label: "Active Teachers", value: String(activeTeachers), helper: "Faculty members" },
          {
            label: "Today's Attendance",
            value: attPct,
            helper: `${todayPresentAtt}/${todayTotalAtt} marked today`,
          },
          {
            label: "Collected vs Due",
            value: formatBDTFromPaisa(collectedPaisa),
            helper: `Due: ${formatBDTFromPaisa(duePaisa)} • ${noticesCount} notices`,
          },
        ],
      };
    }

    if (session.role === "TEACHER") {
      const teacher = await TeacherProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();

      const [assignedSections, todayMarked, diaryCount, upcomingExams] = await Promise.all([
        teacher
          ? TeacherAssignmentModel.countDocuments({ schoolId, teacherId: teacher._id })
          : 0,
        DailyAttendanceModel.countDocuments({
          schoolId,
          dateKey: today,
          markedBy: session.userId,
        }),
        teacher ? DiaryEntryModel.countDocuments({ schoolId, teacherId: teacher._id }) : 0,
        ExamModel.countDocuments({ schoolId, isPublished: false }),
      ]);

      return {
        role: session.role,
        kpis: [
          { label: "Assigned Subjects", value: String(assignedSections), helper: "Active assignments" },
          { label: "Marked Today", value: String(todayMarked), helper: `Date: ${today}` },
          { label: "Diary Entries", value: String(diaryCount), helper: "Published classwork/homework" },
          { label: "Open Exams", value: String(upcomingExams), helper: "Awaiting marks/publish" },
        ],
      };
    }

    if (session.role === "ACCOUNTANT") {
      const [invoices, pendingApprovals] = await Promise.all([
        BillingInvoiceModel.find({ schoolId, status: { $ne: "CANCELLED" } })
          .select("totalPaisa paidPaisa status")
          .lean(),
        LedgerTransactionModel.countDocuments({ schoolId, approvalStatus: "PENDING" }),
      ]);

      const collectedPaisa = invoices.reduce((s, i) => s + i.paidPaisa, 0);
      const duePaisa = invoices.reduce(
        (s, i) => s + Math.max(0, i.totalPaisa - i.paidPaisa),
        0
      );
      const paidCount = invoices.filter((i) => i.status === "PAID").length;

      return {
        role: session.role,
        kpis: [
          { label: "Total Collected", value: formatBDTFromPaisa(collectedPaisa), helper: "Approved BDT ledger" },
          { label: "Outstanding Dues", value: formatBDTFromPaisa(duePaisa), helper: "Across unpaid/partial invoices" },
          { label: "Pending Approvals", value: String(pendingApprovals), helper: "Cash/Bank slips awaiting review" },
          { label: "Paid Invoices", value: `${paidCount}/${invoices.length}`, helper: "Settled invoices" },
        ],
      };
    }

    // PARENT or STUDENT
    let studentIds = session.linkedStudentIds;
    if (session.role === "STUDENT") {
      const own = await StudentProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();
      studentIds = own ? [String(own._id)] : [];
    }

    const [attTotal, attPresent, invoices, publishedExams, diaryCount] = await Promise.all([
      DailyAttendanceModel.countDocuments({ schoolId, studentId: { $in: studentIds } }),
      DailyAttendanceModel.countDocuments({
        schoolId,
        studentId: { $in: studentIds },
        status: { $in: ["PRESENT", "LATE"] },
      }),
      BillingInvoiceModel.find({
        schoolId,
        studentId: { $in: studentIds },
        status: { $ne: "CANCELLED" },
      })
        .select("totalPaisa paidPaisa")
        .lean(),
      ExamModel.countDocuments({ schoolId, isPublished: true }),
      DiaryEntryModel.countDocuments({ schoolId }),
    ]);

    const attPct = attTotal > 0 ? `${Math.round((attPresent / attTotal) * 100)}%` : "—";
    const duePaisa = invoices.reduce(
      (s, i) => s + Math.max(0, i.totalPaisa - i.paidPaisa),
      0
    );

    return {
      role: session.role,
      kpis: [
        { label: "Attendance Rate", value: attPct, helper: `${attPresent}/${attTotal} days present` },
        { label: "Diary & Homework", value: String(diaryCount), helper: "School diary entries" },
        { label: "Published Results", value: String(publishedExams), helper: "Available report cards" },
        { label: "Fee Due", value: formatBDTFromPaisa(duePaisa), helper: "Outstanding BDT balance" },
      ],
    };
  },
};
