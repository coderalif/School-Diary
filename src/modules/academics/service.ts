import {
  AuthError,
  requirePermission,
  type VerifiedSession,
} from "@/modules/identity/policy";
import { academicsRepository } from "@/modules/academics/repository";
import {
  createClassSchema,
  createHolidaySchema,
  createSectionSchema,
  createSessionSchema,
  createShiftSchema,
  createSubjectSchema,
  updateSchoolProfileSchema,
} from "@/modules/academics/schema";

function resolveSchoolId(session: VerifiedSession): string {
  if (!session.activeSchoolId) {
    throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
  }
  return session.activeSchoolId;
}

/**
 * Service layer for School & Academic Setup (Zod -> Policy -> Repository).
 */
export const academicsService = {
  async getSchoolProfile() {
    const session = await requirePermission("read", "school");
    return academicsRepository.getSchoolProfile(resolveSchoolId(session));
  },

  async updateSchoolProfile(rawInput: unknown) {
    const session = await requirePermission("update", "school");
    const parsed = updateSchoolProfileSchema.parse(rawInput);
    return academicsRepository.updateSchoolProfile(resolveSchoolId(session), parsed);
  },

  async listSessions() {
    const session = await requirePermission("read", "session");
    return academicsRepository.listSessions(resolveSchoolId(session));
  },

  async createSession(rawInput: unknown) {
    const session = await requirePermission("create", "session");
    const parsed = createSessionSchema.parse(rawInput);
    return academicsRepository.createSession(resolveSchoolId(session), parsed);
  },

  async setActiveSession(sessionId: string) {
    const session = await requirePermission("update", "session");
    return academicsRepository.setActiveSession(resolveSchoolId(session), sessionId);
  },

  async listShifts() {
    const session = await requirePermission("read", "class");
    return academicsRepository.listShifts(resolveSchoolId(session));
  },

  async createShift(rawInput: unknown) {
    const session = await requirePermission("create", "class");
    const parsed = createShiftSchema.parse(rawInput);
    return academicsRepository.createShift(resolveSchoolId(session), parsed);
  },

  async deleteShift(id: string) {
    const session = await requirePermission("delete", "class");
    return academicsRepository.deleteShift(resolveSchoolId(session), id);
  },

  async listClasses() {
    const session = await requirePermission("read", "class");
    return academicsRepository.listClasses(resolveSchoolId(session));
  },

  async createClass(rawInput: unknown) {
    const session = await requirePermission("create", "class");
    const parsed = createClassSchema.parse(rawInput);
    return academicsRepository.createClass(resolveSchoolId(session), parsed);
  },

  async deleteClass(id: string) {
    const session = await requirePermission("delete", "class");
    return academicsRepository.deleteClass(resolveSchoolId(session), id);
  },

  async listSections(filter?: { sessionId?: string; classId?: string }) {
    const session = await requirePermission("read", "class");
    return academicsRepository.listSections(resolveSchoolId(session), filter);
  },

  async createSection(rawInput: unknown) {
    const session = await requirePermission("create", "class");
    const parsed = createSectionSchema.parse(rawInput);
    return academicsRepository.createSection(resolveSchoolId(session), parsed);
  },

  async deleteSection(id: string) {
    const session = await requirePermission("delete", "class");
    return academicsRepository.deleteSection(resolveSchoolId(session), id);
  },

  async listSubjects(classId?: string) {
    const session = await requirePermission("read", "class");
    return academicsRepository.listSubjects(resolveSchoolId(session), classId);
  },

  async createSubject(rawInput: unknown) {
    const session = await requirePermission("create", "class");
    const parsed = createSubjectSchema.parse(rawInput);
    return academicsRepository.createSubject(resolveSchoolId(session), parsed);
  },

  async deleteSubject(id: string) {
    const session = await requirePermission("delete", "class");
    return academicsRepository.deleteSubject(resolveSchoolId(session), id);
  },

  async listHolidays(sessionId?: string) {
    const session = await requirePermission("read", "session");
    return academicsRepository.listHolidays(resolveSchoolId(session), sessionId);
  },

  async createHoliday(rawInput: unknown) {
    const session = await requirePermission("create", "session");
    const parsed = createHolidaySchema.parse(rawInput);
    return academicsRepository.createHoliday(resolveSchoolId(session), parsed);
  },

  async deleteHoliday(id: string) {
    const session = await requirePermission("delete", "session");
    return academicsRepository.deleteHoliday(resolveSchoolId(session), id);
  },
};
