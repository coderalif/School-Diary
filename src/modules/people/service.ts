import {
  AuthError,
  requirePermission,
  type VerifiedSession,
} from "@/modules/identity/policy";
import { assertStudentOwnership } from "@/modules/people/policy";
import { peopleRepository } from "@/modules/people/repository";
import {
  createGuardianSchema,
  createStaffSchema,
  createStudentSchema,
  createTeacherAssignmentSchema,
  createTeacherSchema,
  promoteStudentSchema,
  updateStudentSchema,
} from "@/modules/people/schema";

function resolveSchoolId(session: VerifiedSession): string {
  if (!session.activeSchoolId) {
    throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
  }
  return session.activeSchoolId;
}

export const peopleService = {
  async listStudents(params: {
    search?: string;
    status?: string;
    classId?: string;
    sectionId?: string;
    sessionId?: string;
    page?: number;
    limit?: number;
  }) {
    const session = await requirePermission("read", "student");
    const schoolId = resolveSchoolId(session);

    let scopedStudentIds: string[] | undefined;
    if (session.role === "PARENT") {
      scopedStudentIds = session.linkedStudentIds;
    } else if (session.role === "STUDENT") {
      const ownId = await peopleRepository.findOwnStudentId(schoolId, session.userId);
      scopedStudentIds = ownId ? [ownId] : [];
    } else if (session.role === "TEACHER") {
      scopedStudentIds = await peopleRepository.findTeacherAssignedStudentIds(
        schoolId,
        session.userId
      );
    }

    return peopleRepository.listStudents(schoolId, {
      ...params,
      scopedStudentIds,
      page: Math.max(1, params.page ?? 1),
      limit: Math.min(50, Math.max(1, params.limit ?? 20)),
    });
  },

  async getStudentById(studentId: string) {
    const session = await requirePermission("read", "student");
    const schoolId = resolveSchoolId(session);

    const ownStudentId =
      session.role === "STUDENT"
        ? await peopleRepository.findOwnStudentId(schoolId, session.userId)
        : null;
    const assignedStudentIds =
      session.role === "TEACHER"
        ? await peopleRepository.findTeacherAssignedStudentIds(schoolId, session.userId)
        : undefined;

    assertStudentOwnership(session, studentId, { ownStudentId, assignedStudentIds });
    return peopleRepository.findStudentById(schoolId, studentId);
  },

  async createStudent(rawInput: unknown) {
    const session = await requirePermission("create", "student");
    const schoolId = resolveSchoolId(session);
    const parsed = createStudentSchema.parse(rawInput);
    return peopleRepository.createStudentWithEnrollment(schoolId, parsed);
  },

  async updateStudent(studentId: string, rawInput: unknown) {
    const session = await requirePermission("update", "student");
    const schoolId = resolveSchoolId(session);
    const parsed = updateStudentSchema.parse(rawInput);
    return peopleRepository.updateStudent(schoolId, studentId, parsed);
  },

  async promoteStudent(studentId: string, rawInput: unknown) {
    const session = await requirePermission("update", "student");
    const schoolId = resolveSchoolId(session);
    const parsed = promoteStudentSchema.parse(rawInput);
    return peopleRepository.promoteStudent(schoolId, studentId, parsed);
  },

  async listGuardians() {
    const session = await requirePermission("read", "guardian");
    return peopleRepository.listGuardians(resolveSchoolId(session));
  },

  async createGuardian(rawInput: unknown) {
    const session = await requirePermission("create", "guardian");
    const parsed = createGuardianSchema.parse(rawInput);
    return peopleRepository.createGuardian(resolveSchoolId(session), parsed);
  },

  async listTeachers() {
    const session = await requirePermission("read", "teacher");
    return peopleRepository.listTeachers(resolveSchoolId(session));
  },

  async createTeacher(rawInput: unknown) {
    const session = await requirePermission("create", "teacher");
    const parsed = createTeacherSchema.parse(rawInput);
    return peopleRepository.createTeacher(resolveSchoolId(session), parsed);
  },

  async assignTeacher(rawInput: unknown) {
    const session = await requirePermission("update", "teacher");
    const parsed = createTeacherAssignmentSchema.parse(rawInput);
    return peopleRepository.createTeacherAssignment(resolveSchoolId(session), parsed);
  },

  async listStaff() {
    const session = await requirePermission("read", "teacher");
    return peopleRepository.listStaff(resolveSchoolId(session));
  },

  async createStaff(rawInput: unknown) {
    const session = await requirePermission("create", "teacher");
    const parsed = createStaffSchema.parse(rawInput);
    return peopleRepository.createStaff(resolveSchoolId(session), parsed);
  },
};
