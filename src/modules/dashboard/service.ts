import { connectDB } from "@/lib/db/mongoose";
import { formatBDTFromPaisa } from "@/lib/utils";
import {
  AcademicClassModel,
  AcademicSectionModel,
  HolidayModel,
  SchoolProfileModel,
} from "@/modules/academics/models";
import { MembershipModel } from "@/modules/identity/models";
import { requireSession } from "@/modules/identity/policy";
import { DailyAttendanceModel } from "@/modules/attendance/models";
import { toDhakaDateKey } from "@/modules/attendance/schema";
import { BillingInvoiceModel, LedgerTransactionModel } from "@/modules/billing/models";
import { DiaryEntryModel } from "@/modules/diary/models";
import { ExamModel } from "@/modules/exams/models";
import { SchoolNoticeModel } from "@/modules/notices/models";
import {
  EnrollmentModel,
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

export interface AttendanceTrendPoint {
  dateKey: string;
  present: number;
  late: number;
  absent: number;
  excused: number;
  total: number;
  rate: number;
}

export interface BillingBreakdown {
  billedPaisa: number;
  collectedPaisa: number;
  duePaisa: number;
  paidCount: number;
  partialCount: number;
  unpaidCount: number;
  pendingApprovalCount: number;
}

export interface LinkedStudentSummary {
  id: string;
  studentId: string;
  name: string;
  nameBn?: string;
  status: string;
  className?: string;
  sectionName?: string;
  rollNo?: number;
  todayAttendance?: string | null;
}

export interface UpcomingScheduleItem {
  title: string;
  startDate: string;
  endDate: string;
  daysLeft: number;
}

export interface DashboardAnalytics {
  attendanceTrend?: AttendanceTrendPoint[];
  billingBreakdown?: BillingBreakdown;
  linkedStudents?: LinkedStudentSummary[];
  nextExam?: UpcomingScheduleItem | null;
  nextHoliday?: UpcomingScheduleItem | null;
}

function buildAttendanceTrend(
  rows: Array<{ dateKey: string; status: string }>
): AttendanceTrendPoint[] {
  const byDate = new Map<string, Omit<AttendanceTrendPoint, "dateKey" | "rate">>();
  for (const row of rows) {
    const bucket = byDate.get(row.dateKey) ?? {
      present: 0,
      late: 0,
      absent: 0,
      excused: 0,
      total: 0,
    };
    bucket.total += 1;
    if (row.status === "PRESENT") bucket.present += 1;
    else if (row.status === "LATE") bucket.late += 1;
    else if (row.status === "ABSENT") bucket.absent += 1;
    else bucket.excused += 1;
    byDate.set(row.dateKey, bucket);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([dateKey, counts]) => ({
      dateKey,
      ...counts,
      rate:
        counts.total > 0
          ? Math.round(((counts.present + counts.late) / counts.total) * 100)
          : 0,
    }));
}

function buildBillingBreakdown(
  invoices: Array<{ totalPaisa: number; paidPaisa: number; status?: string }>,
  pendingApprovalCount: number
): BillingBreakdown {
  let billedPaisa = 0;
  let collectedPaisa = 0;
  let duePaisa = 0;
  let paidCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;

  for (const inv of invoices) {
    billedPaisa += inv.totalPaisa;
    collectedPaisa += inv.paidPaisa;
    duePaisa += Math.max(0, inv.totalPaisa - inv.paidPaisa);
    if (inv.status === "PAID") paidCount += 1;
    else if (inv.status === "PARTIAL") partialCount += 1;
    else unpaidCount += 1;
  }

  return {
    billedPaisa,
    collectedPaisa,
    duePaisa,
    paidCount,
    partialCount,
    unpaidCount,
    pendingApprovalCount,
  };
}

export const dashboardService = {
  async getOverview(): Promise<{
    role: string;
    kpis: KpiCardData[];
    schools?: PlatformSchoolSummary[];
    analytics?: DashboardAnalytics;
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
        recentAttRows,
        invoices,
        pendingApprovals,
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
        DailyAttendanceModel.find({ schoolId })
          .sort({ dateKey: -1 })
          .limit(350)
          .select("dateKey status")
          .lean<{ dateKey: string; status: string }[]>(),
        BillingInvoiceModel.find({ schoolId, status: { $ne: "CANCELLED" } })
          .select("totalPaisa paidPaisa status")
          .lean(),
        LedgerTransactionModel.countDocuments({ schoolId, approvalStatus: "PENDING" }),
        SchoolNoticeModel.countDocuments({ schoolId }),
      ]);

      const attPct =
        todayTotalAtt > 0 ? `${Math.round((todayPresentAtt / todayTotalAtt) * 100)}%` : "—";
      const billingBreakdown = buildBillingBreakdown(invoices, pendingApprovals);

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
            value: formatBDTFromPaisa(billingBreakdown.collectedPaisa),
            helper: `Due: ${formatBDTFromPaisa(billingBreakdown.duePaisa)} • ${noticesCount} notices`,
          },
        ],
        analytics: {
          attendanceTrend: buildAttendanceTrend(recentAttRows),
          billingBreakdown,
        },
      };
    }

    if (session.role === "TEACHER") {
      const teacher = await TeacherProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();

      const assignments = teacher
        ? await TeacherAssignmentModel.find({ schoolId, teacherId: teacher._id })
            .select("classId sectionId")
            .lean()
        : [];

      const [todayMarked, recentAttRows, diaryCount, upcomingExams] = await Promise.all([
        DailyAttendanceModel.countDocuments({
          schoolId,
          dateKey: today,
          markedBy: session.userId,
        }),
        assignments.length > 0
          ? DailyAttendanceModel.find({
              schoolId,
              $or: assignments.map((a) => ({ classId: a.classId, sectionId: a.sectionId })),
            })
              .sort({ dateKey: -1 })
              .limit(250)
              .select("dateKey status")
              .lean<{ dateKey: string; status: string }[]>()
          : Promise.resolve([]),
        teacher ? DiaryEntryModel.countDocuments({ schoolId, teacherId: teacher._id }) : 0,
        ExamModel.countDocuments({ schoolId, isPublished: false }),
      ]);

      return {
        role: session.role,
        kpis: [
          { label: "Assigned Subjects", value: String(assignments.length), helper: "Active assignments" },
          { label: "Marked Today", value: String(todayMarked), helper: `Date: ${today}` },
          { label: "Diary Entries", value: String(diaryCount), helper: "Published classwork/homework" },
          { label: "Open Exams", value: String(upcomingExams), helper: "Awaiting marks/publish" },
        ],
        analytics: {
          attendanceTrend: buildAttendanceTrend(recentAttRows),
        },
      };
    }

    if (session.role === "ACCOUNTANT") {
      const [invoices, pendingApprovals] = await Promise.all([
        BillingInvoiceModel.find({ schoolId, status: { $ne: "CANCELLED" } })
          .select("totalPaisa paidPaisa status")
          .lean(),
        LedgerTransactionModel.countDocuments({ schoolId, approvalStatus: "PENDING" }),
      ]);

      const billingBreakdown = buildBillingBreakdown(invoices, pendingApprovals);

      return {
        role: session.role,
        kpis: [
          {
            label: "Total Collected",
            value: formatBDTFromPaisa(billingBreakdown.collectedPaisa),
            helper: "Approved BDT ledger",
          },
          {
            label: "Outstanding Dues",
            value: formatBDTFromPaisa(billingBreakdown.duePaisa),
            helper: "Across unpaid/partial invoices",
          },
          {
            label: "Pending Approvals",
            value: String(pendingApprovals),
            helper: "Cash/Bank slips awaiting review",
          },
          {
            label: "Paid Invoices",
            value: `${billingBreakdown.paidCount}/${invoices.length}`,
            helper: "Settled invoices",
          },
        ],
        analytics: {
          billingBreakdown,
        },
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

    const nowDate = new Date();
    const [
      studentProfiles,
      enrollments,
      attRows,
      todayAttRows,
      classes,
      sections,
      invoices,
      publishedExams,
      nextExamDoc,
      nextHolidayDoc,
    ] = await Promise.all([
      studentIds.length > 0
        ? StudentProfileModel.find({ schoolId, _id: { $in: studentIds } })
            .select("_id studentId name nameBn status")
            .lean<{ _id: unknown; studentId: string; name: string; nameBn?: string; status?: string }[]>()
        : Promise.resolve([]),
      studentIds.length > 0
        ? EnrollmentModel.find({ schoolId, studentId: { $in: studentIds }, status: "ACTIVE" })
            .select("studentId classId sectionId rollNo")
            .lean<{ studentId: unknown; classId: unknown; sectionId: unknown; rollNo?: number }[]>()
        : Promise.resolve([]),
      studentIds.length > 0
        ? DailyAttendanceModel.find({ schoolId, studentId: { $in: studentIds } })
            .sort({ dateKey: -1 })
            .limit(90)
            .select("dateKey status")
            .lean<{ dateKey: string; status: string }[]>()
        : Promise.resolve([]),
      studentIds.length > 0
        ? DailyAttendanceModel.find({ schoolId, studentId: { $in: studentIds }, dateKey: today })
            .select("studentId status")
            .lean<{ studentId: unknown; status: string }[]>()
        : Promise.resolve([]),
      AcademicClassModel.find({ schoolId }).select("_id name").lean<{ _id: unknown; name: string }[]>(),
      AcademicSectionModel.find({ schoolId }).select("_id name").lean<{ _id: unknown; name: string }[]>(),
      studentIds.length > 0
        ? BillingInvoiceModel.find({
            schoolId,
            studentId: { $in: studentIds },
            status: { $ne: "CANCELLED" },
          })
            .select("totalPaisa paidPaisa status")
            .lean()
        : Promise.resolve([]),
      ExamModel.countDocuments({ schoolId, isPublished: true }),
      ExamModel.findOne({ schoolId, endDate: { $gte: nowDate } })
        .sort({ startDate: 1 })
        .select("name startDate endDate")
        .lean<{ name: string; startDate: Date; endDate: Date } | null>(),
      HolidayModel.findOne({ schoolId, endDate: { $gte: nowDate } })
        .sort({ startDate: 1 })
        .select("title startDate endDate")
        .lean<{ title: string; startDate: Date; endDate: Date } | null>(),
    ]);

    // why: Scope diary count strictly to the student's enrolled class/section rather than all school entries.
    const diaryCount =
      enrollments.length > 0
        ? await DiaryEntryModel.countDocuments({
            schoolId,
            $or: enrollments.map((e) => ({ classId: e.classId, sectionId: e.sectionId })),
          })
        : 0;

    const attTotal = attRows.length;
    const attPresent = attRows.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
    const attPct = attTotal > 0 ? `${Math.round((attPresent / attTotal) * 100)}%` : "—";
    const billingBreakdown = buildBillingBreakdown(invoices, 0);

    const classNameMap = new Map(classes.map((c) => [String(c._id), c.name]));
    const sectionNameMap = new Map(sections.map((s) => [String(s._id), s.name]));
    const enrollmentByStudent = new Map(
      enrollments.map((e) => [String(e.studentId), e])
    );
    const todayAttByStudent = new Map(
      todayAttRows.map((a) => [String(a.studentId), a.status])
    );

    const calcDaysLeft = (start: Date) =>
      Math.max(0, Math.ceil((new Date(start).getTime() - nowDate.getTime()) / (24 * 60 * 60 * 1000)));

    return {
      role: session.role,
      kpis: [
        { label: "Attendance Rate", value: attPct, helper: `${attPresent}/${attTotal} days present` },
        { label: "Diary & Homework", value: String(diaryCount), helper: "Assigned to your class" },
        { label: "Published Results", value: String(publishedExams), helper: "Available report cards" },
        { label: "Fee Due", value: formatBDTFromPaisa(billingBreakdown.duePaisa), helper: "Outstanding BDT balance" },
      ],
      analytics: {
        attendanceTrend: buildAttendanceTrend(attRows),
        billingBreakdown: session.role === "PARENT" ? billingBreakdown : undefined,
        linkedStudents: studentProfiles.map((s) => {
          const id = String(s._id);
          const enr = enrollmentByStudent.get(id);
          return {
            id,
            studentId: s.studentId,
            name: s.name,
            nameBn: s.nameBn,
            status: s.status ?? "ACTIVE",
            className: enr ? classNameMap.get(String(enr.classId)) : undefined,
            sectionName: enr ? sectionNameMap.get(String(enr.sectionId)) : undefined,
            rollNo: enr?.rollNo,
            todayAttendance: todayAttByStudent.get(id) ?? null,
          };
        }),
        nextExam: nextExamDoc
          ? {
              title: nextExamDoc.name,
              startDate: new Date(nextExamDoc.startDate).toISOString(),
              endDate: new Date(nextExamDoc.endDate).toISOString(),
              daysLeft: calcDaysLeft(nextExamDoc.startDate),
            }
          : null,
        nextHoliday: nextHolidayDoc
          ? {
              title: nextHolidayDoc.title,
              startDate: new Date(nextHolidayDoc.startDate).toISOString(),
              endDate: new Date(nextHolidayDoc.endDate).toISOString(),
              daysLeft: calcDaysLeft(nextHolidayDoc.startDate),
            }
          : null,
      },
    };
  },
};
