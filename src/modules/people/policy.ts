import { AuthError, type VerifiedSession } from "../identity/policy-core.ts";

export interface StudentOwnershipContext {
  ownStudentId?: string | null;
  assignedStudentIds?: string[];
}

/**
 * Pure ownership guard for student records.
 * Enforces: PARENT -> linked children only; STUDENT -> self only; TEACHER -> assigned section students only.
 */
export function assertStudentOwnership(
  session: VerifiedSession,
  targetStudentId: string,
  context: StudentOwnershipContext = {}
): void {
  if (
    session.role === "SUPER_ADMIN" ||
    session.role === "SCHOOL_ADMIN" ||
    session.role === "ACCOUNTANT"
  ) {
    return;
  }

  if (session.role === "PARENT") {
    if (!session.linkedStudentIds.includes(targetStudentId)) {
      throw new AuthError(
        "Parents can only access records of linked children.",
        403,
        "OWNERSHIP_DENIED"
      );
    }
    return;
  }

  if (session.role === "STUDENT") {
    if (!context.ownStudentId || context.ownStudentId !== targetStudentId) {
      throw new AuthError(
        "Students can only access their own profile.",
        403,
        "OWNERSHIP_DENIED"
      );
    }
    return;
  }

  if (session.role === "TEACHER") {
    if (!context.assignedStudentIds?.includes(targetStudentId)) {
      throw new AuthError(
        "Teachers can only access students in their assigned classes/sections.",
        403,
        "OWNERSHIP_DENIED"
      );
    }
    return;
  }

  throw new AuthError("Access denied.", 403, "OWNERSHIP_DENIED");
}
