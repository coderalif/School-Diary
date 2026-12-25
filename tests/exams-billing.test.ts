import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import {
  AuthError,
  assertPermission,
  type VerifiedSession,
} from "../src/modules/identity/policy-core.ts";
import {
  computeOverallGPA,
  computeSubjectGrade,
  type GradingRule,
} from "../src/modules/exams/grading.ts";
import {
  computeInvoiceTotalPaisa,
  createInvoiceSchema,
  recordManualPaymentSchema,
} from "../src/modules/billing/schema.ts";
import {
  isWebhookTimestampFresh,
  verifyGatewayWebhookSignature,
} from "../src/modules/billing/webhook.ts";

const makeSession = (role: VerifiedSession["role"]): VerifiedSession => ({
  sessionId: "sess-p6",
  userId: "user-p6",
  name: "Test User",
  activeSchoolId: "school-dhaka-01",
  role,
  membershipStatus: "ACTIVE",
  linkedStudentIds: [],
  expiresAt: new Date(Date.now() + 3600_000),
});

const CUSTOM_SCALE: GradingRule[] = [
  { minPercentage: 80, maxPercentage: 100, grade: "A+", gradePoint: 5.0 },
  { minPercentage: 70, maxPercentage: 79.99, grade: "A", gradePoint: 4.0 },
  { minPercentage: 33, maxPercentage: 69.99, grade: "B", gradePoint: 3.0 },
];

describe("Phase 6 — Configurable Grading & GPA Engine", () => {
  it("computes subject grade and overall GPA from school-configured scale", () => {
    const math = computeSubjectGrade(85, 100, 33, false, CUSTOM_SCALE);
    const eng = computeSubjectGrade(72, 100, 33, false, CUSTOM_SCALE);
    assert.equal(math.grade, "A+");
    assert.equal(eng.grade, "A");
    assert.equal(computeOverallGPA([math, eng]), 4.5);
  });

  it("forces F and 0.00 GPA when absent or below passMarks", () => {
    const failed = computeSubjectGrade(30, 100, 33, false, CUSTOM_SCALE);
    const absent = computeSubjectGrade(90, 100, 33, true, CUSTOM_SCALE);
    assert.equal(failed.grade, "F");
    assert.equal(absent.grade, "F");
    assert.equal(computeOverallGPA([failed, absent]), 0);
  });
});

describe("Phase 6 — Integer Paisa Billing & Webhook Signature", () => {
  it("computes invoice total in integer paisa and rejects fractional paisa", () => {
    const total = computeInvoiceTotalPaisa(
      [{ amountPaisa: 250000 }, { amountPaisa: 50000 }],
      25000,
      10000
    );
    assert.equal(total, 285000);

    assert.throws(() =>
      createInvoiceSchema.parse({
        sessionId: "s1",
        studentId: "stu1",
        invoiceNumber: "INV-1",
        items: [{ title: "Fee", amountPaisa: 100.5 }],
        dueDate: "2026-05-30",
      })
    );

    assert.throws(() =>
      recordManualPaymentSchema.parse({
        invoiceId: "inv1",
        amountPaisa: 50.25,
        method: "CASH",
      })
    );
  });

  it("verifies gateway webhook HMAC signature in constant time", () => {
    const secret = "test-webhook-secret-32chars-minimum";
    const body = JSON.stringify({
      schoolId: "school-dhaka-01",
      invoiceId: "inv-1",
      gatewayProvider: "bkash",
      gatewayTxnId: "BKX-998877",
      amountPaisa: 250000,
    });
    const validSig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    assert.equal(verifyGatewayWebhookSignature(body, validSig, secret), true);
    assert.equal(verifyGatewayWebhookSignature(body, "invalid-sig", secret), false);
    assert.equal(verifyGatewayWebhookSignature(body, null, secret), false);

    const nowMs = 1_700_000_000_000;
    assert.equal(isWebhookTimestampFresh(String(Math.floor(nowMs / 1000)), nowMs), true);
    assert.equal(
      isWebhookTimestampFresh(new Date(nowMs - 60_000).toISOString(), nowMs),
      true
    );
    assert.equal(
      isWebhookTimestampFresh(new Date(nowMs - 10 * 60_000).toISOString(), nowMs),
      false
    );
    assert.equal(isWebhookTimestampFresh(null, nowMs), false);
  });
});

describe("Phase 6 — RBAC Separation (Accountant vs Teacher vs Admin)", () => {
  it("blocks ACCOUNTANT from reading or entering exam marks (403)", () => {
    const accountant = makeSession("ACCOUNTANT");
    assert.throws(
      () => assertPermission(accountant, "read", "mark"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
    assert.throws(
      () => assertPermission(accountant, "create", "mark"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
  });

  it("blocks TEACHER from fee ledger mutations and exam publish lock (403)", () => {
    const teacher = makeSession("TEACHER");
    assert.throws(
      () => assertPermission(teacher, "create", "invoice"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
    assert.throws(
      () => assertPermission(teacher, "approve", "payment"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
    assert.throws(
      () => assertPermission(teacher, "publish", "exam"),
      (err: unknown) => err instanceof AuthError && err.statusCode === 403
    );
  });
});
