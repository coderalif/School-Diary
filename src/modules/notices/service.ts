import { connectDB } from "@/lib/db/mongoose";
import { AuthError, requirePermission } from "@/modules/identity/policy";
import { SchoolNoticeModel } from "@/modules/notices/models";
import { createNoticeSchema } from "@/modules/notices/schema";
import { getNotificationAdapter } from "@/modules/notices/adapter";
import { EnrollmentModel, StudentProfileModel } from "@/modules/people/models";

export const noticesService = {
  async listNotices() {
    const session = await requirePermission("read", "notice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };

    if (session.role === "TEACHER") {
      query.audience = { $in: ["ALL", "TEACHER"] };
    } else if (session.role === "ACCOUNTANT") {
      query.audience = { $in: ["ALL", "ACCOUNTANT"] };
    } else if (session.role === "STUDENT" || session.role === "PARENT") {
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

      const enrollments =
        studentIds.length > 0
          ? await EnrollmentModel.find({
              schoolId,
              studentId: { $in: studentIds },
              status: "ACTIVE",
            })
              .select("classId sectionId")
              .lean()
          : [];

      const roleAudience = session.role === "PARENT" ? "PARENT" : "STUDENT";
      query.$or = [
        { audience: "ALL" },
        { audience: roleAudience },
        ...enrollments.map((e) => ({
          audience: "CLASS",
          targetClassId: e.classId,
        })),
      ];
    }

    return SchoolNoticeModel.find(query)
      .sort({ isPinned: -1, publishedAt: -1 })
      .limit(100)
      .lean();
  },

  async createNotice(rawInput: unknown) {
    const session = await requirePermission("create", "notice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = createNoticeSchema.parse(rawInput);
    await connectDB();

    const created = await SchoolNoticeModel.create({
      ...parsed,
      schoolId,
      authorId: session.userId,
      deliveryStatus: "QUEUED",
      publishedAt: parsed.publishedAt ?? new Date(),
    });

    const adapter = getNotificationAdapter(parsed.channel);
    const dispatchResult = await adapter.dispatch({
      schoolId,
      noticeId: String(created._id),
      title: created.title,
      audience: created.audience,
      channel: parsed.channel,
    });

    created.deliveryStatus = dispatchResult.status;
    if (dispatchResult.error) {
      created.deliveryError = dispatchResult.error;
    }
    await created.save();

    return created.toObject();
  },

  async deleteNotice(id: string) {
    const session = await requirePermission("delete", "notice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }
    await connectDB();
    return SchoolNoticeModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },
};
