import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AuthError,
  assertMembership,
  assertPermission,
  assertSessionValid,
  type VerifiedSession,
} from "../src/modules/identity/policy-core.ts";
import { hashPassword, verifyPassword } from "../src/modules/identity/password.ts";
import { normalizeBDPhone } from "../src/modules/identity/schema.ts";
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from "../src/modules/identity/token.ts";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from "../src/modules/identity/rate-limit.ts";

const activeTeacher: VerifiedSession = {
  sessionId: "sess-1",
  userId: "user-t1",
  name: "Mahmudul Hasan",
  email: "teacher@dhakaideal.edu.bd",
  activeSchoolId: "school-dhaka-01",
  role: "TEACHER",
  membershipStatus: "ACTIVE",
  linkedStudentIds: [],
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
};

const activeStudent: VerifiedSession = {
  ...activeTeacher,
  sessionId: "sess-2",
  userId: "user-s1",
  name: "Arafat Hossain",
  role: "STUDENT",
};

describe("Phase 2 — Authentication & Password Security", () => {
  it("hashes and verifies passwords with bcryptjs and rejects invalid credentials", async () => {
    const hash = await hashPassword("SecretPass#2026");
    assert.equal(await verifyPassword("SecretPass#2026", hash), true);
    assert.equal(await verifyPassword("WrongPassword", hash), false);
  });

  it("normalizes Bangladesh +880 phone numbers", () => {
    assert.equal(normalizeBDPhone("01712345678"), "+8801712345678");
    assert.equal(normalizeBDPhone("8801712345678"), "+8801712345678");
    assert.equal(normalizeBDPhone("+880 1712-345678"), "+8801712345678");
    assert.equal(normalizeBDPhone("12345"), null);
  });

  it("rate limits repeated failed login attempts per IP + identifier", () => {
    const ip = "203.0.113.10";
    const id = "user@dhakaideal.edu.bd";
    clearLoginRateLimit(ip, id);

    for (let i = 0; i < 5; i += 1) {
      assert.equal(checkLoginRateLimit(ip, id).allowed, true);
      recordFailedLoginAttempt(ip, id);
    }

    const blocked = checkLoginRateLimit(ip, id);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
    clearLoginRateLimit(ip, id);
  });
});

describe("Phase 2 — Session Expiry, Revocation, Cross-School & Role Guards", () => {
  it("rejects tampered signed session tokens", () => {
    const { signedToken } = createSignedSessionToken();
    assert.ok(verifySignedSessionToken(signedToken));
    assert.equal(verifySignedSessionToken(`${signedToken}tamper`), null);
  });

  it("returns 401 for missing/revoked or expired sessions", () => {
    assert.throws(
      () => assertSessionValid(null),
      (err: unknown) => err instanceof AuthError && err.statusCode === 401
    );

    const expired: VerifiedSession = {
      ...activeTeacher,
      expiresAt: new Date(Date.now() - 1000),
    };
    assert.throws(
      () => assertSessionValid(expired),
      (err: unknown) => err instanceof AuthError && err.statusCode === 401
    );
  });

  it("returns 403 for cross-school access denial and suspended memberships", () => {
    assert.throws(
      () => assertMembership(activeTeacher, "school-chattogram-02"),
      (err: unknown) =>
        err instanceof AuthError &&
        err.statusCode === 403 &&
        err.code === "CROSS_TENANT_DENIED"
    );

    assert.throws(
      () =>
        assertMembership({
          ...activeTeacher,
          membershipStatus: "SUSPENDED",
        }),
      (err: unknown) =>
        err instanceof AuthError &&
        err.statusCode === 403 &&
        err.code === "MEMBERSHIP_INACTIVE"
    );
  });

  it("returns 403 on role mismatch", () => {
    assert.throws(
      () => assertPermission(activeStudent, "create", "diary"),
      (err: unknown) =>
        err instanceof AuthError &&
        err.statusCode === 403 &&
        err.code === "FORBIDDEN_ROLE"
    );

    assert.throws(
      () => assertPermission(activeTeacher, "approve", "payment"),
      (err: unknown) =>
        err instanceof AuthError &&
        err.statusCode === 403 &&
        err.code === "FORBIDDEN_ROLE"
    );
  });
});
