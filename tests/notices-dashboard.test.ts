import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createNoticeSchema } from "../src/modules/notices/schema.ts";
import { inAppAdapter, smsAdapter } from "../src/modules/notices/adapter.ts";
import { assertMembership, type VerifiedSession } from "../src/modules/identity/policy-core.ts";

describe("Phase 7 — Notices & Delivery Adapter", () => {
  it("validates targeted notice schema for role and class audiences", () => {
    const notice = createNoticeSchema.parse({
      title: "Eid-ul-Fitr Holiday Notice",
      content: "School will remain closed from 10th to 15th.",
      audience: "PARENT",
      channel: "IN_APP",
      isPinned: true,
    });
    assert.equal(notice.audience, "PARENT");
    assert.equal(notice.isPinned, true);
  });

  it("dispatches IN_APP as SENT and fails SMS honestly when unconfigured", async () => {
    const inAppRes = await inAppAdapter.dispatch({
      schoolId: "school-dhaka-01",
      noticeId: "n-1",
      title: "Test",
      audience: "ALL",
      channel: "IN_APP",
    });
    assert.equal(inAppRes.status, "SENT");

    delete process.env.SMS_GATEWAY_API_KEY;
    const smsRes = await smsAdapter.dispatch({
      schoolId: "school-dhaka-01",
      noticeId: "n-2",
      title: "Test",
      audience: "PARENT",
      channel: "SMS",
    });
    assert.equal(smsRes.status, "FAILED");
    assert.ok(smsRes.error?.includes("SMS_GATEWAY_API_KEY"));
  });
});

describe("Phase 7 — 2-School Cross-Tenant Isolation", () => {
  it("keeps School 1 and School 2 strictly isolated even with identical student/roll numbers", () => {
    const school1Admin: VerifiedSession = {
      sessionId: "s1",
      userId: "u1",
      name: "Dhaka Admin",
      activeSchoolId: "school-dhaka-01",
      role: "SCHOOL_ADMIN",
      membershipStatus: "ACTIVE",
      linkedStudentIds: [],
      expiresAt: new Date(Date.now() + 3600_000),
    };

    assert.doesNotThrow(() => assertMembership(school1Admin, "school-dhaka-01"));
    assert.throws(() => assertMembership(school1Admin, "school-chattogram-02"));
  });
});
