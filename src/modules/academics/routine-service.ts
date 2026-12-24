import { connectDB } from "@/lib/db/mongoose";
import { ConflictError } from "@/lib/http";
import { AuthError, requirePermission } from "@/modules/identity/policy";
import { RoutineSlotModel } from "@/modules/academics/routine-models";
import {
  createRoutineSlotSchema,
  detectRoutineConflicts,
} from "@/modules/academics/routine-conflict";

export const routineService = {
  async listRoutine(filter: {
    sessionId?: string;
    classId?: string;
    sectionId?: string;
    teacherId?: string;
  }) {
    const session = await requirePermission("read", "class");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (filter.sessionId) query.sessionId = filter.sessionId;
    if (filter.classId) query.classId = filter.classId;
    if (filter.sectionId) query.sectionId = filter.sectionId;
    if (filter.teacherId) query.teacherId = filter.teacherId;

    return RoutineSlotModel.find(query)
      .sort({ dayOfWeek: 1, periodNo: 1 })
      .lean();
  },

  async createSlot(rawInput: unknown) {
    const session = await requirePermission("create", "class");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = createRoutineSlotSchema.parse(rawInput);
    await connectDB();

    const sameDaySlots = await RoutineSlotModel.find({
      schoolId,
      sessionId: parsed.sessionId,
      dayOfWeek: parsed.dayOfWeek,
    }).lean();

    const conflicts = detectRoutineConflicts(
      {
        dayOfWeek: parsed.dayOfWeek,
        startTime: parsed.startTime,
        endTime: parsed.endTime,
        teacherId: parsed.teacherId,
        roomNo: parsed.roomNo,
        classId: parsed.classId,
        sectionId: parsed.sectionId,
      },
      sameDaySlots.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        teacherId: String(s.teacherId),
        roomNo: s.roomNo,
        classId: String(s.classId),
        sectionId: String(s.sectionId),
      }))
    );

    if (conflicts.length > 0) {
      throw new ConflictError(
        conflicts.map((c) => c.message).join(" "),
        "ROUTINE_CONFLICT"
      );
    }

    return RoutineSlotModel.create({ ...parsed, schoolId });
  },

  async deleteSlot(id: string) {
    const session = await requirePermission("delete", "class");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    return RoutineSlotModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },
};
