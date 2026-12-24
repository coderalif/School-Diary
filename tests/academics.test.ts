import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AuthError,
  assertPermission,
  type VerifiedSession,
} from "../src/modules/identity/policy-core.ts";
import {
  createClassSchema,
  createHolidaySchema,
  createSectionSchema,
  createSessionSchema,
  createShiftSchema,
  createSubjectSchema,
  updateSchoolProfileSchema,
} from "../src/modules/academics/schema.ts";

const makeSession = (role: VerifiedSession["role"]): VerifiedSession => ({
  sessionId: "sess-1",
  userId: "user-1",
  name: "Test User",
  activeSchoolId: "school-dhaka-01",
  role,
  membershipStatus: "ACTIVE",
  linkedStudentIds: [],
  expiresAt: new Date(Date.now() + 3600_000),
});

describe("Phase 3 — Academics Zod Schemas (Bangladesh Localization)", () => {
  it("validates school profile with Bangla name and +880 phone", () => {
    const valid = updateSchoolProfileSchema.parse({
      name: "Dhaka Ideal Model School",
      nameBn: "ঢাকা আইডিয়াল মডেল স্কুল",
      phone: "+8801712345678",
      email: "info@dhakaideal.edu.bd",
      address: { division: "Dhaka", district: "Dhaka", upazila: "Mirpur" },
    });
    assert.equal(valid.nameBn, "ঢাকা আইডিয়াল মডেল স্কুল");

    assert.throws(() =>
      updateSchoolProfileSchema.parse({
        name: "Test School",
        phone: "01712345678", // must be +880 canonical
      })
    );
  });

  it("enforces session and holiday date range invariants", () => {
    const validSession = createSessionSchema.parse({
      name: "2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    });
    assert.equal(validSession.name, "2026");

    assert.throws(() =>
      createSessionSchema.parse({
        name: "Invalid",
        startDate: "2026-12-31",
        endDate: "2026-01-01",
      })
    );

    assert.throws(() =>
      createHolidaySchema.parse({
        sessionId: "s1",
        title: "Eid",
        startDate: "2026-06-10",
        endDate: "2026-06-08",
      })
    );
  });

  it("validates shift, class, section, and subject schemas", () => {
    assert.equal(
      createShiftSchema.parse({
        name: "Morning",
        startTime: "08:00",
        endTime: "12:30",
      }).name,
      "Morning"
    );
    assert.equal(
      createClassSchema.parse({ name: "Class 6", numericOrder: 6 }).numericOrder,
      6
    );
    assert.equal(
      createSectionSchema.parse({
        sessionId: "s1",
        classId: "c1",
        name: "A",
        capacity: 45,
      }).capacity,
      45
    );
    assert.equal(
      createSubjectSchema.parse({
        classId: "c1",
        name: "Bangla 1st Paper",
        nameBn: "বাংলা ১ম পত্র",
        code: "BAN101",
      }).code,
      "BAN101"
    );
  });
});

describe("Phase 3 — Academics RBAC Permissions", () => {
  it("allows SCHOOL_ADMIN to mutate school, sessions, and classes", () => {
    const admin = makeSession("SCHOOL_ADMIN");
    assert.doesNotThrow(() => assertPermission(admin, "update", "school"));
    assert.doesNotThrow(() => assertPermission(admin, "create", "session"));
    assert.doesNotThrow(() => assertPermission(admin, "delete", "class"));
  });

  it("grants read-only access to TEACHER, STUDENT, PARENT and blocks mutations (403)", () => {
    for (const role of ["TEACHER", "STUDENT", "PARENT"] as const) {
      const sess = makeSession(role);
      assert.doesNotThrow(() => assertPermission(sess, "read", "school"));
      assert.doesNotThrow(() => assertPermission(sess, "read", "session"));
      assert.doesNotThrow(() => assertPermission(sess, "read", "class"));

      assert.throws(
        () => assertPermission(sess, "create", "session"),
        (err: unknown) => err instanceof AuthError && err.statusCode === 403
      );
      assert.throws(
        () => assertPermission(sess, "update", "school"),
        (err: unknown) => err instanceof AuthError && err.statusCode === 403
      );
    }
  });
});
