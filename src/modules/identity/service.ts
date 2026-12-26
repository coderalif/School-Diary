import { loginSchema, normalizeBDPhone, switchSchoolSchema } from "@/modules/identity/schema.ts";
import { verifyPassword } from "@/modules/identity/password.ts";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/modules/identity/rate-limit.ts";
import {
  checkPersistentLoginLimit,
  clearPersistentLoginLimit,
  recordPersistentFailedLogin,
} from "@/modules/identity/rate-limit-store.ts";
import {
  clearSessionCookie,
  createSignedSessionToken,
  hashSessionToken,
  setSessionCookie,
  verifySignedSessionToken,
} from "@/modules/identity/session.ts";
import {
  AuthError,
  assertSessionValid,
  type VerifiedSession,
} from "@/modules/identity/policy.ts";
import { identityRepository } from "@/modules/identity/repository.ts";
import { type V1Role } from "@/modules/identity/models.ts";

export class RateLimitError extends Error {
  public readonly statusCode = 429;
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(`Too many login attempts. Try again in ${retryAfterSeconds}s.`);
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export const ROLE_HOME_PATH: Record<V1Role, string> = {
  SUPER_ADMIN: "/super-admin",
  SCHOOL_ADMIN: "/admin",
  TEACHER: "/teacher",
  ACCOUNTANT: "/accountant",
  PARENT: "/parent",
  STUDENT: "/student",
};

export const identityService = {
  async login(
    rawInput: unknown,
    meta: { ipAddress: string; userAgent?: string }
  ) {
    const parsed = loginSchema.parse(rawInput);
    const normalizedPhone = normalizeBDPhone(parsed.identifier);
    const normalizedEmail = parsed.identifier.toLowerCase();
    const rateKey = normalizedPhone ?? normalizedEmail;

    const rate = checkLoginRateLimit(meta.ipAddress, rateKey);
    if (!rate.allowed) {
      throw new RateLimitError(rate.retryAfterSeconds);
    }

    // why: Run persistent rate-limit lookup and user lookup in parallel to minimize login round-trips.
    const [persistentRate, user] = await Promise.all([
      checkPersistentLoginLimit(meta.ipAddress, rateKey),
      identityRepository.findUserForLogin(
        normalizedPhone ? { phone: normalizedPhone } : { email: normalizedEmail }
      ),
    ]);
    if (!persistentRate.allowed) {
      throw new RateLimitError(persistentRate.retryAfterSeconds);
    }

    if (!user || !user.isActive) {
      recordFailedLoginAttempt(meta.ipAddress, rateKey);
      await recordPersistentFailedLogin(meta.ipAddress, rateKey);
      throw new AuthError("Invalid email/phone or password.", 401, "INVALID_CREDENTIALS");
    }

    const passwordOk = await verifyPassword(parsed.password, user.passwordHash);
    if (!passwordOk) {
      recordFailedLoginAttempt(meta.ipAddress, rateKey);
      await recordPersistentFailedLogin(meta.ipAddress, rateKey);
      throw new AuthError("Invalid email/phone or password.", 401, "INVALID_CREDENTIALS");
    }

    const memberships = await identityRepository.findActiveMemberships(String(user._id));
    if (memberships.length === 0) {
      throw new AuthError(
        "No active school membership is assigned to this account.",
        403,
        "NO_ACTIVE_MEMBERSHIP"
      );
    }

    clearLoginRateLimit(meta.ipAddress, rateKey);

    const primaryMembership = memberships[0];
    const activeSchoolId = primaryMembership.schoolId
      ? String(primaryMembership.schoolId)
      : null;

    const { signedToken, tokenHash, expiresAt } = createSignedSessionToken();
    await Promise.all([
      clearPersistentLoginLimit(meta.ipAddress, rateKey),
      identityRepository.createSession({
        tokenHash,
        userId: String(user._id),
        activeSchoolId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt,
      }),
      identityRepository.touchLastLogin(String(user._id)),
    ]);

    await setSessionCookie(signedToken, expiresAt);

    const role = primaryMembership.role as V1Role;

    return {
      user: {
        id: String(user._id),
        name: user.name,
        nameBn: user.nameBn ?? undefined,
        role,
        activeSchoolId,
        redirectTo: ROLE_HOME_PATH[role],
      },
    };
  },

  async logout(signedToken: string | undefined) {
    if (signedToken) {
      const rawToken = verifySignedSessionToken(signedToken);
      if (rawToken) {
        await identityRepository.deleteSessionByTokenHash(hashSessionToken(rawToken));
      }
    }
    await clearSessionCookie();
  },

  async switchSchool(session: VerifiedSession | null, rawInput: unknown) {
    const valid = assertSessionValid(session);
    const { schoolId } = switchSchoolSchema.parse(rawInput);

    const membership = await identityRepository.findActiveMembershipForSchool(
      valid.userId,
      schoolId
    );
    if (!membership) {
      throw new AuthError(
        "You do not have an active membership in the requested school.",
        403,
        "CROSS_TENANT_DENIED"
      );
    }

    await identityRepository.updateSessionSchool(valid.sessionId, schoolId);
    const role = membership.role as V1Role;

    return {
      activeSchoolId: schoolId,
      role,
      redirectTo: ROLE_HOME_PATH[role],
    };
  },
};
