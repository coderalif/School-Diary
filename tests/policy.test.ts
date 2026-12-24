import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AuthError,
  assertMembership,
  assertPermission,
  type VerifiedSession,
} from "../src/modules/identity/policy-core.ts";
import { bdtToPaisa, formatBDT } from "../src/lib/config/bd.ts";

const activeTeacherSession: VerifiedSession = {
  sessionId: "sess-1",
  userId: "user-t1",
  name: "Teacher",
  activeSchoolId: "school-dhaka-01",
  role: "TEACHER",
  membershipStatus: "ACTIVE",
  linkedStudentIds: [],
  expiresAt: new Date(Date.now() + 3600_000),
};

describe("Centralized Policy Guard & BD Config", () => {
  it("rejects unauthenticated or suspended memberships", () => {
    assert.throws(
      () => assertMembership(null),
      (err: unknown) => err instanceof AuthError && err.statusCode === 401
    );

    assert.throws(
      () =>
        assertMembership({
          ...activeTeacherSession,
          membershipStatus: "SUSPENDED",
        }),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
  });

  it("enforces role permissions and cross-school isolation", () => {
    const member = assertPermission(activeTeacherSession, "create", "diary");
    assert.equal(member.activeSchoolId, "school-dhaka-01");

    assert.throws(
      () => assertPermission(activeTeacherSession, "create", "invoice"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );

    assert.throws(
      () => assertMembership(activeTeacherSession, "school-chattogram-02"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
  });

  it("converts BDT to integer paisa and formats cleanly", () => {
    assert.equal(bdtToPaisa(1500.5), 150050);
    assert.equal(formatBDT(150000), "৳1,500");
    assert.equal(formatBDT(150050), "৳1,500.50");
  });
});
