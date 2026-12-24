import { connectDB, withTransaction } from "@/lib/db/mongoose";
import {
  AcademicClassModel,
  AcademicSectionModel,
  AcademicSessionRecordModel,
  AcademicSubjectModel,
  HolidayModel,
  SchoolProfileModel,
  ShiftModel,
} from "@/modules/academics/models";

/**
 * Repository layer for School & Academic Setup.
 * Every query and mutation is strictly scoped by the session-derived schoolId.
 */
export const academicsRepository = {
  async getSchoolProfile(schoolId: string) {
    await connectDB();
    return SchoolProfileModel.findById(schoolId).lean();
  },

  async updateSchoolProfile(schoolId: string, data: Record<string, unknown>) {
    await connectDB();
    return SchoolProfileModel.findByIdAndUpdate(
      schoolId,
      { $set: data },
      { new: true, runValidators: true }
    ).lean();
  },

  async listSessions(schoolId: string) {
    await connectDB();
    return AcademicSessionRecordModel.find({ schoolId })
      .sort({ startDate: -1 })
      .lean();
  },

  async createSession(
    schoolId: string,
    data: { name: string; startDate: Date; endDate: Date; isCurrent: boolean }
  ) {
    if (!data.isCurrent) {
      await connectDB();
      return AcademicSessionRecordModel.create({ ...data, schoolId });
    }

    return withTransaction(async (dbSession) => {
      await AcademicSessionRecordModel.updateMany(
        { schoolId, isCurrent: true },
        { $set: { isCurrent: false } },
        { session: dbSession }
      );
      const [created] = await AcademicSessionRecordModel.create(
        [{ ...data, schoolId }],
        { session: dbSession }
      );
      return created.toObject();
    });
  },

  async setActiveSession(schoolId: string, sessionId: string) {
    return withTransaction(async (dbSession) => {
      const target = await AcademicSessionRecordModel.findOne({
        _id: sessionId,
        schoolId,
      }).session(dbSession);

      if (!target) {
        return null;
      }

      // Unset all current sessions before activating the target inside one transaction
      // so a school never has two active sessions simultaneously.
      await AcademicSessionRecordModel.updateMany(
        { schoolId, isCurrent: true },
        { $set: { isCurrent: false } },
        { session: dbSession }
      );

      target.isCurrent = true;
      await target.save({ session: dbSession });
      return target.toObject();
    });
  },

  async listShifts(schoolId: string) {
    await connectDB();
    return ShiftModel.find({ schoolId }).sort({ startTime: 1 }).lean();
  },

  async createShift(
    schoolId: string,
    data: { name: string; nameBn?: string; startTime: string; endTime: string }
  ) {
    await connectDB();
    return ShiftModel.create({ ...data, schoolId });
  },

  async deleteShift(schoolId: string, id: string) {
    await connectDB();
    return ShiftModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },

  async listClasses(schoolId: string) {
    await connectDB();
    return AcademicClassModel.find({ schoolId }).sort({ numericOrder: 1 }).lean();
  },

  async createClass(
    schoolId: string,
    data: { name: string; nameBn?: string; numericOrder: number }
  ) {
    await connectDB();
    return AcademicClassModel.create({ ...data, schoolId });
  },

  async deleteClass(schoolId: string, id: string) {
    await connectDB();
    return AcademicClassModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },

  async listSections(schoolId: string, filter?: { sessionId?: string; classId?: string }) {
    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (filter?.sessionId) query.sessionId = filter.sessionId;
    if (filter?.classId) query.classId = filter.classId;
    return AcademicSectionModel.find(query).sort({ name: 1 }).lean();
  },

  async createSection(
    schoolId: string,
    data: {
      sessionId: string;
      classId: string;
      shiftId?: string;
      name: string;
      capacity: number;
    }
  ) {
    await connectDB();
    return AcademicSectionModel.create({ ...data, schoolId });
  },

  async deleteSection(schoolId: string, id: string) {
    await connectDB();
    return AcademicSectionModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },

  async listSubjects(schoolId: string, classId?: string) {
    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (classId) query.classId = classId;
    return AcademicSubjectModel.find(query).sort({ code: 1 }).lean();
  },

  async createSubject(
    schoolId: string,
    data: {
      classId: string;
      name: string;
      nameBn?: string;
      code: string;
      isOptional: boolean;
    }
  ) {
    await connectDB();
    return AcademicSubjectModel.create({ ...data, schoolId });
  },

  async deleteSubject(schoolId: string, id: string) {
    await connectDB();
    return AcademicSubjectModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },

  async listHolidays(schoolId: string, sessionId?: string) {
    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (sessionId) query.sessionId = sessionId;
    return HolidayModel.find(query).sort({ startDate: 1 }).lean();
  },

  async createHoliday(
    schoolId: string,
    data: {
      sessionId: string;
      title: string;
      titleBn?: string;
      type: "government" | "school";
      startDate: Date;
      endDate: Date;
    }
  ) {
    await connectDB();
    return HolidayModel.create({ ...data, schoolId });
  },

  async deleteHoliday(schoolId: string, id: string) {
    await connectDB();
    return HolidayModel.findOneAndDelete({ _id: id, schoolId }).lean();
  },
};
