import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AuthError, type VerifiedSession } from "../src/modules/identity/policy-core.ts";
import { assertStudentOwnership } from "../src/modules/people/policy.ts";
import {
  createGuardianSchema,
  createStudentSchema,
  promoteStudentSchema,
} from "../src/modules/people/schema.ts";

const makeSession = (
  role: VerifiedSession["role"],
  linkedStudentIds: string[] = []
): VerifiedSession => ({
  sessionId: "sess-p4",
  userId: "user-p4",
  name: "Test User",
  activeSchoolId: "school-dhaka-01",
  role,
  membershipStatus: "ACTIVE",
  linkedStudentIds,
  expiresAt: new Date(Date.now() + 3600_000),
});

describe("Phase 4 — People Zod Schemas & Bangladesh Localization", () => {
  it("normalizes +880 guardian phone and validates student lifecycle & enrollment", () => {
    const parsed = createStudentSchema.parse({
      admissionNumber: "ADM-2026-101",
      studentId: "STU-2026-101",
      name: "Nadia Islam",
      nameBn: "নাদিয়া ইসলাম",
      dob: "2014-05-12",
      gender: "female",
      status: "ACTIVE",
      sessionId: "sess-2026",
      classId: "cls-6",
      sectionId: "sec-a",
      rollNo: 12,
      guardian: {
        name: "Kamrul Islam",
        phone: "01712345678",
        relation: "father",
      },
    });

    assert.equal(parsed.nameBn, "নাদিয়া ইসলাম");
    assert.equal(parsed.guardian?.phone, "+8801712345678");
    assert.equal(parsed.rollNo, 12);
  });

  it("validates multi-student guardian linking and promotion payload", () => {
    const guardian = createGuardianSchema.parse({
      name: "Kamrul Islam",
      phone: "8801812345678",
      relation: "father",
      studentIds: ["stu-1", "stu-2"],
    });
    assert.equal(guardian.phone, "+8801812345678");
    assert.equal(guardian.studentIds.length, 2);

    const promo = promoteStudentSchema.parse({
      targetSessionId: "sess-2027",
      targetClassId: "cls-7",
      targetSectionId: "sec-a",
      newRollNo: 5,
    });
    assert.equal(promo.newRollNo, 5);
  });
});

describe("Phase 4 — Ownership Enforcement (Parent / Student / Teacher)", () => {
  it("allows PARENT to read linked children and denies unlinked students (403)", () => {
    const parent = makeSession("PARENT", ["stu-child-1", "stu-child-2"]);
    assert.doesNotThrow(() => assertStudentOwnership(parent, "stu-child-1"));

    assert.throws(
      () => assertStudentOwnership(parent, "stu-stranger-99"),
      (err: unknown) =>
        err instanceof AuthError &&
        err.statusCode === 403 &&
        err.code === "OWNERSHIP_DENIED"
    );
  });

  it("allows STUDENT to read self only and denies other students (403)", () => {
    const student = makeSession("STUDENT");
    assert.doesNotThrow(() =>
      assertStudentOwnership(student, "stu-self-1", { ownStudentId: "stu-self-1" })
    );

    assert.throws(
      () =>
        assertStudentOwnership(student, "stu-other-2", { ownStudentId: "stu-self-1" }),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
  });

  it("allows TEACHER to read assigned-section students only (403)", () => {
    const teacher = makeSession("TEACHER");
    assert.doesNotThrow(() =>
      assertStudentOwnership(teacher, "stu-assigned-1", {
        assignedStudentIds: ["stu-assigned-1", "stu-assigned-2"],
      })
    );

    assert.throws(
      () =>
        assertStudentOwnership(teacher, "stu-unassigned-3", {
          assignedStudentIds: ["stu-assigned-1"],
        }),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
  });
});
