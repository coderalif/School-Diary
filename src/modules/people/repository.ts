import { connectDB, withTransaction } from "@/lib/db/mongoose";
import {
  EnrollmentModel,
  GuardianProfileModel,
  StaffProfileModel,
  StudentProfileModel,
  TeacherAssignmentModel,
  TeacherProfileModel,
} from "@/modules/people/models";

export const peopleRepository = {
  async findOwnStudentId(schoolId: string, userId: string): Promise<string | null> {
    await connectDB();
    const doc = await StudentProfileModel.findOne({ schoolId, userId })
      .select("_id")
      .lean();
    return doc ? String(doc._id) : null;
  },

  async findTeacherAssignedStudentIds(
    schoolId: string,
    userId: string
  ): Promise<string[]> {
    await connectDB();
    const teacher = await TeacherProfileModel.findOne({ schoolId, userId })
      .select("_id")
      .lean();
    if (!teacher) return [];

    const assignments = await TeacherAssignmentModel.find({
      schoolId,
      teacherId: teacher._id,
    })
      .select("sessionId classId sectionId")
      .lean();

    if (assignments.length === 0) return [];

    const enrollments = await EnrollmentModel.find({
      schoolId,
      $or: assignments.map((a) => ({
        sessionId: a.sessionId,
        classId: a.classId,
        sectionId: a.sectionId,
      })),
    })
      .select("studentId")
      .lean();

    return Array.from(new Set(enrollments.map((e) => String(e.studentId))));
  },

  async listStudents(
    schoolId: string,
    filter: {
      search?: string;
      status?: string;
      classId?: string;
      sectionId?: string;
      sessionId?: string;
      scopedStudentIds?: string[];
      page: number;
      limit: number;
    }
  ) {
    await connectDB();
    const query: Record<string, unknown> = { schoolId };

    if (filter.scopedStudentIds) {
      query._id = { $in: filter.scopedStudentIds };
    }
    if (filter.status) {
      query.status = filter.status;
    }
    if (filter.search) {
      const regex = new RegExp(filter.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [
        { name: regex },
        { nameBn: regex },
        { studentId: regex },
        { admissionNumber: regex },
      ];
    }

    if (filter.classId || filter.sectionId || filter.sessionId) {
      const enrollQuery: Record<string, unknown> = { schoolId };
      if (filter.sessionId) enrollQuery.sessionId = filter.sessionId;
      if (filter.classId) enrollQuery.classId = filter.classId;
      if (filter.sectionId) enrollQuery.sectionId = filter.sectionId;
      const enrolls = await EnrollmentModel.find(enrollQuery).select("studentId").lean();
      const ids = enrolls.map((e) => e.studentId);
      query._id = filter.scopedStudentIds
        ? { $in: ids.filter((id) => filter.scopedStudentIds?.includes(String(id))) }
        : { $in: ids };
    }

    const skip = (filter.page - 1) * filter.limit;
    const [items, total] = await Promise.all([
      StudentProfileModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(filter.limit)
        .lean(),
      StudentProfileModel.countDocuments(query),
    ]);

    const studentIds = items.map((s) => s._id);
    const enrollments = await EnrollmentModel.find({
      schoolId,
      studentId: { $in: studentIds },
    })
      .sort({ createdAt: -1 })
      .lean();

    const enrollmentByStudent = new Map<string, (typeof enrollments)[number]>();
    for (const e of enrollments) {
      const key = String(e.studentId);
      if (!enrollmentByStudent.has(key)) {
        enrollmentByStudent.set(key, e);
      }
    }

    return {
      items: items.map((s) => ({
        ...s,
        currentEnrollment: enrollmentByStudent.get(String(s._id)) ?? null,
      })),
      total,
      page: filter.page,
      totalPages: Math.max(1, Math.ceil(total / filter.limit)),
    };
  },

  async findStudentById(schoolId: string, studentId: string) {
    await connectDB();
    const [student, enrollments] = await Promise.all([
      StudentProfileModel.findOne({ _id: studentId, schoolId }).lean(),
      EnrollmentModel.find({ schoolId, studentId }).sort({ createdAt: -1 }).lean(),
    ]);
    if (!student) return null;
    return { ...student, enrollments };
  },

  async createStudentWithEnrollment(
    schoolId: string,
    input: {
      admissionNumber: string;
      studentId: string;
      name: string;
      nameBn?: string;
      dob: Date;
      gender: "male" | "female" | "other";
      bloodGroup?: string;
      address?: string;
      addressBn?: string;
      status: string;
      sessionId: string;
      classId: string;
      sectionId: string;
      rollNo: number;
      guardian?: {
        name: string;
        nameBn?: string;
        phone: string;
        relation: "father" | "mother" | "guardian";
      };
    }
  ) {
    return withTransaction(async (dbSession) => {
      const [student] = await StudentProfileModel.create(
        [
          {
            schoolId,
            admissionNumber: input.admissionNumber,
            studentId: input.studentId,
            name: input.name,
            nameBn: input.nameBn,
            dob: input.dob,
            gender: input.gender,
            bloodGroup: input.bloodGroup,
            address: input.address,
            addressBn: input.addressBn,
            status: input.status,
          },
        ],
        { session: dbSession }
      );

      // Unique roll index on (schoolId, sessionId, classId, sectionId, rollNo)
      // rejects duplicate roll numbers inside the same section atomically.
      const [enrollment] = await EnrollmentModel.create(
        [
          {
            schoolId,
            sessionId: input.sessionId,
            studentId: student._id,
            classId: input.classId,
            sectionId: input.sectionId,
            rollNo: input.rollNo,
            status: "ACTIVE",
          },
        ],
        { session: dbSession }
      );

      if (input.guardian) {
        const [guardian] = await GuardianProfileModel.create(
          [
            {
              schoolId,
              name: input.guardian.name,
              nameBn: input.guardian.nameBn,
              phone: input.guardian.phone,
              relation: input.guardian.relation,
              studentIds: [student._id],
            },
          ],
          { session: dbSession }
        );
        student.guardianIds = [guardian._id];
        await student.save({ session: dbSession });
      }

      return {
        student: student.toObject(),
        enrollment: enrollment.toObject(),
      };
    });
  },

  async updateStudent(schoolId: string, studentId: string, data: Record<string, unknown>) {
    await connectDB();
    return StudentProfileModel.findOneAndUpdate(
      { _id: studentId, schoolId },
      { $set: data },
      { new: true, runValidators: true }
    ).lean();
  },

  async promoteStudent(
    schoolId: string,
    studentId: string,
    input: {
      targetSessionId: string;
      targetClassId: string;
      targetSectionId: string;
      newRollNo: number;
    }
  ) {
    return withTransaction(async (dbSession) => {
      const student = await StudentProfileModel.findOne({
        _id: studentId,
        schoolId,
      }).session(dbSession);
      if (!student) return null;

      // Mark prior active enrollment as PROMOTED without overwriting historical session data.
      await EnrollmentModel.updateMany(
        { schoolId, studentId, status: "ACTIVE" },
        { $set: { status: "PROMOTED" } },
        { session: dbSession }
      );

      const [newEnrollment] = await EnrollmentModel.create(
        [
          {
            schoolId,
            sessionId: input.targetSessionId,
            studentId,
            classId: input.targetClassId,
            sectionId: input.targetSectionId,
            rollNo: input.newRollNo,
            status: "ACTIVE",
          },
        ],
        { session: dbSession }
      );

      student.status = "PROMOTED";
      await student.save({ session: dbSession });

      return newEnrollment.toObject();
    });
  },

  async listGuardians(schoolId: string) {
    await connectDB();
    return GuardianProfileModel.find({ schoolId }).sort({ createdAt: -1 }).limit(200).lean();
  },

  async createGuardian(
    schoolId: string,
    input: {
      name: string;
      nameBn?: string;
      phone: string;
      email?: string;
      relation: "father" | "mother" | "guardian";
      occupation?: string;
      studentIds: string[];
    }
  ) {
    return withTransaction(async (dbSession) => {
      const [guardian] = await GuardianProfileModel.create(
        [{ ...input, schoolId }],
        { session: dbSession }
      );

      await StudentProfileModel.updateMany(
        { _id: { $in: input.studentIds }, schoolId },
        { $addToSet: { guardianIds: guardian._id } },
        { session: dbSession }
      );

      return guardian.toObject();
    });
  },

  async listTeachers(schoolId: string) {
    await connectDB();
    const [teachers, assignments] = await Promise.all([
      TeacherProfileModel.find({ schoolId }).sort({ createdAt: -1 }).limit(200).lean(),
      TeacherAssignmentModel.find({ schoolId }).limit(500).lean(),
    ]);
    return { teachers, assignments };
  },

  async createTeacher(schoolId: string, input: Record<string, unknown>) {
    await connectDB();
    return TeacherProfileModel.create({ ...input, schoolId });
  },

  async createTeacherAssignment(schoolId: string, input: Record<string, unknown>) {
    await connectDB();
    return TeacherAssignmentModel.create({ ...input, schoolId });
  },

  async listStaff(schoolId: string) {
    await connectDB();
    return StaffProfileModel.find({ schoolId }).sort({ createdAt: -1 }).limit(200).lean();
  },

  async createStaff(schoolId: string, input: Record<string, unknown>) {
    await connectDB();
    return StaffProfileModel.create({ ...input, schoolId });
  },
};
