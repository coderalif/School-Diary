import type { MembershipStatus, V1Role } from "@/modules/identity/models";

export type PolicyAction = "create" | "read" | "update" | "delete" | "approve" | "publish";

export type PolicyResource =
  | "school"
  | "session"
  | "class"
  | "student"
  | "guardian"
  | "teacher"
  | "attendance"
  | "diary"
  | "exam"
  | "mark"
  | "invoice"
  | "payment"
  | "notice"
  | "audit";

export class AuthError extends Error {
  public readonly statusCode: 401 | 403;
  public readonly code: string;

  constructor(message: string, statusCode: 401 | 403, code: string) {
    super(message);
    this.name = "AuthError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface VerifiedSession {
  sessionId: string;
  userId: string;
  name: string;
  nameBn?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  activeSchoolId: string | null;
  role: V1Role;
  membershipStatus: MembershipStatus;
  linkedStudentIds: string[];
  expiresAt: Date;
}

const V1_PERMISSIONS: Record<V1Role, Partial<Record<PolicyResource, PolicyAction[]>>> = {
  SUPER_ADMIN: {
    school: ["create", "read", "update", "delete"],
    session: ["create", "read", "update", "delete"],
    class: ["create", "read", "update", "delete"],
    student: ["create", "read", "update", "delete"],
    guardian: ["create", "read", "update", "delete"],
    teacher: ["create", "read", "update", "delete"],
    attendance: ["read"],
    diary: ["read"],
    exam: ["create", "read", "update", "delete", "publish"],
    mark: ["read"],
    invoice: ["read"],
    payment: ["read", "approve"],
    notice: ["create", "read", "update", "delete"],
    audit: ["read"],
  },
  SCHOOL_ADMIN: {
    school: ["read", "update"],
    session: ["create", "read", "update", "delete"],
    class: ["create", "read", "update", "delete"],
    student: ["create", "read", "update", "delete"],
    guardian: ["create", "read", "update", "delete"],
    teacher: ["create", "read", "update", "delete"],
    attendance: ["create", "read", "update", "delete"],
    diary: ["create", "read", "update", "delete"],
    exam: ["create", "read", "update", "delete", "publish"],
    mark: ["create", "read", "update"],
    invoice: ["create", "read", "update", "delete"],
    payment: ["create", "read", "approve"],
    notice: ["create", "read", "update", "delete"],
    audit: ["read"],
  },
  TEACHER: {
    school: ["read"],
    session: ["read"],
    class: ["read"],
    student: ["read"],
    guardian: ["read"],
    teacher: ["read"],
    attendance: ["create", "read", "update"],
    diary: ["create", "read", "update", "delete"],
    exam: ["read"],
    mark: ["create", "read", "update"],
    notice: ["create", "read"],
  },
  ACCOUNTANT: {
    school: ["read"],
    session: ["read"],
    student: ["read"],
    invoice: ["create", "read", "update", "delete"],
    payment: ["create", "read", "approve"],
    notice: ["read"],
  },
  PARENT: {
    school: ["read"],
    session: ["read"],
    class: ["read"],
    student: ["read"],
    attendance: ["read"],
    diary: ["read"],
    exam: ["read"],
    mark: ["read"],
    invoice: ["read"],
    payment: ["create", "read"],
    notice: ["read"],
  },
  STUDENT: {
    school: ["read"],
    session: ["read"],
    class: ["read"],
    student: ["read"],
    attendance: ["read"],
    diary: ["read"],
    exam: ["read"],
    mark: ["read"],
    invoice: ["read"],
    payment: ["read"],
    notice: ["read"],
  },
};

export function assertSessionValid(session: VerifiedSession | null): VerifiedSession {
  if (!session) {
    throw new AuthError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    throw new AuthError("Session has expired.", 401, "SESSION_EXPIRED");
  }
  return session;
}

export function assertMembership(
  session: VerifiedSession | null,
  requestedSchoolId?: string
): VerifiedSession {
  const valid = assertSessionValid(session);

  if (valid.membershipStatus !== "ACTIVE") {
    throw new AuthError("School membership is not active.", 403, "MEMBERSHIP_INACTIVE");
  }

  if (valid.role === "SUPER_ADMIN") {
    return valid;
  }

  if (!valid.activeSchoolId) {
    throw new AuthError("No active school selected.", 403, "NO_ACTIVE_SCHOOL");
  }

  if (requestedSchoolId && requestedSchoolId !== valid.activeSchoolId) {
    throw new AuthError("Cross-school access is forbidden.", 403, "CROSS_TENANT_DENIED");
  }

  return valid;
}

export function assertPermission(
  session: VerifiedSession | null,
  action: PolicyAction,
  resource: PolicyResource,
  requestedSchoolId?: string
): VerifiedSession {
  const member = assertMembership(session, requestedSchoolId);
  const allowed = V1_PERMISSIONS[member.role]?.[resource] ?? [];

  if (!allowed.includes(action)) {
    throw new AuthError(
      `Role '${member.role}' is not permitted to ${action} ${resource}.`,
      403,
      "FORBIDDEN_ROLE"
    );
  }

  return member;
}
