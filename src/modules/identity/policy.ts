import { cookies } from "next/headers";
import { connectDB } from "@/lib/db/mongoose";
import {
  IdentityUserModel,
  MembershipModel,
  SessionModel,
  type MembershipStatus,
  type V1Role,
} from "@/modules/identity/models";
import {
  SESSION_COOKIE_NAME,
  hashSessionToken,
  verifySignedSessionToken,
} from "@/modules/identity/token";
import {
  assertMembership,
  assertPermission,
  assertSessionValid,
  type PolicyAction,
  type PolicyResource,
  type VerifiedSession,
} from "@/modules/identity/policy-core";

export {
  AuthError,
  assertMembership,
  assertPermission,
  assertSessionValid,
  type PolicyAction,
  type PolicyResource,
  type VerifiedSession,
} from "@/modules/identity/policy-core";

/**
 * Loads and verifies the current user's server-side session from the HTTP-only cookie and MongoDB.
 */
export async function getOptionalSession(): Promise<VerifiedSession | null> {
  const cookieStore = await cookies();
  const signedToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!signedToken) return null;

  const rawToken = verifySignedSessionToken(signedToken);
  if (!rawToken) return null;

  await connectDB();
  const tokenHash = hashSessionToken(rawToken);
  const sessionDoc = await SessionModel.findOne({
    tokenHash,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!sessionDoc) return null;

  const user = await IdentityUserModel.findById(sessionDoc.userId).lean();
  if (!user || !user.isActive) return null;

  const membershipQuery = sessionDoc.activeSchoolId
    ? { userId: user._id, schoolId: sessionDoc.activeSchoolId }
    : { userId: user._id, role: "SUPER_ADMIN" };

  const membership = await MembershipModel.findOne(membershipQuery).lean();
  if (!membership) return null;

  return {
    sessionId: String(sessionDoc._id),
    userId: String(user._id),
    name: user.name,
    nameBn: user.nameBn ?? undefined,
    email: user.email ?? undefined,
    phone: user.phone ?? undefined,
    avatarUrl: user.avatarUrl ?? undefined,
    activeSchoolId: sessionDoc.activeSchoolId ? String(sessionDoc.activeSchoolId) : null,
    role: membership.role as V1Role,
    membershipStatus: membership.status as MembershipStatus,
    linkedStudentIds: (membership.linkedStudentIds ?? []).map((id: unknown) => String(id)),
    expiresAt: new Date(sessionDoc.expiresAt),
  };
}

export async function requireSession(): Promise<VerifiedSession> {
  const session = await getOptionalSession();
  return assertSessionValid(session);
}

export async function requireMembership(schoolId?: string): Promise<VerifiedSession> {
  const session = await getOptionalSession();
  return assertMembership(session, schoolId);
}

export async function requirePermission(
  action: PolicyAction,
  resource: PolicyResource,
  schoolId?: string
): Promise<VerifiedSession> {
  const session = await getOptionalSession();
  return assertPermission(session, action, resource, schoolId);
}
