import { connectDB, withTransaction } from "@/lib/db/mongoose";
import { ConflictError } from "@/lib/http";
import { AuthError, requirePermission } from "@/modules/identity/policy";
import {
  BillingInvoiceModel,
  FeeStructureModel,
  LedgerTransactionModel,
} from "@/modules/billing/models";
import {
  computeInvoiceTotalPaisa,
  createFeeStructureSchema,
  createInvoiceSchema,
  gatewayWebhookSchema,
  recordManualPaymentSchema,
} from "@/modules/billing/schema";
import {
  isWebhookTimestampFresh,
  verifyGatewayWebhookSignature,
} from "@/modules/billing/webhook";
import { StudentProfileModel } from "@/modules/people/models";

export const billingService = {
  async listFeeStructures() {
    const session = await requirePermission("read", "invoice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }
    await connectDB();
    return FeeStructureModel.find({ schoolId }).sort({ createdAt: -1 }).limit(100).lean();
  },

  async createFeeStructure(rawInput: unknown) {
    const session = await requirePermission("create", "invoice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }
    const parsed = createFeeStructureSchema.parse(rawInput);
    await connectDB();
    return FeeStructureModel.create({ ...parsed, schoolId });
  },

  async listInvoices() {
    const session = await requirePermission("read", "invoice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (session.role === "PARENT") {
      query.studentId = { $in: session.linkedStudentIds };
    } else if (session.role === "STUDENT") {
      const own = await StudentProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();
      if (!own) return [];
      query.studentId = own._id;
    }

    return BillingInvoiceModel.find(query).sort({ createdAt: -1 }).limit(100).lean();
  },

  async createInvoice(rawInput: unknown) {
    const session = await requirePermission("create", "invoice");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = createInvoiceSchema.parse(rawInput);
    const totalPaisa = computeInvoiceTotalPaisa(
      parsed.items,
      parsed.waiverPaisa,
      parsed.finePaisa
    );

    await connectDB();
    return BillingInvoiceModel.create({
      ...parsed,
      schoolId,
      totalPaisa,
      paidPaisa: 0,
      status: totalPaisa === 0 ? "PAID" : "UNPAID",
    });
  },

  async listPayments() {
    const session = await requirePermission("read", "payment");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    await connectDB();
    const query: Record<string, unknown> = { schoolId };
    if (session.role === "PARENT") {
      query.studentId = { $in: session.linkedStudentIds };
    } else if (session.role === "STUDENT") {
      const own = await StudentProfileModel.findOne({
        schoolId,
        userId: session.userId,
      })
        .select("_id")
        .lean();
      if (!own) return [];
      query.studentId = own._id;
    }

    return LedgerTransactionModel.find(query).sort({ createdAt: -1 }).limit(100).lean();
  },

  /**
   * Records a manual Cash or Bank-slip payment in PENDING state.
   * Ledger balance is only credited once an ACCOUNTANT (or Admin) approves it.
   */
  async submitManualPayment(rawInput: unknown) {
    const session = await requirePermission("create", "payment");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    const parsed = recordManualPaymentSchema.parse(rawInput);
    await connectDB();

    const invoice = await BillingInvoiceModel.findOne({
      _id: parsed.invoiceId,
      schoolId,
    }).lean();
    if (!invoice) {
      throw new AuthError("Invoice not found.", 403, "NOT_FOUND");
    }

    if (
      session.role === "PARENT" &&
      !session.linkedStudentIds.includes(String(invoice.studentId))
    ) {
      throw new AuthError("Parents can only submit payments for linked children.", 403, "OWNERSHIP_DENIED");
    }

    const receiptNumber = `RCP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    return LedgerTransactionModel.create({
      schoolId,
      invoiceId: invoice._id,
      studentId: invoice.studentId,
      receiptNumber,
      amountPaisa: parsed.amountPaisa,
      method: parsed.method,
      slipReference: parsed.slipReference,
      approvalStatus: "PENDING",
    });
  },

  /**
   * Approves a pending Cash/Bank-slip transaction inside an atomic MongoDB transaction,
   * updating invoice.paidPaisa and invoice.status together.
   */
  async approveManualPayment(txnId: string) {
    const session = await requirePermission("approve", "payment");
    const schoolId = session.activeSchoolId;
    if (!schoolId) {
      throw new AuthError("Active school context is required.", 403, "NO_ACTIVE_SCHOOL");
    }

    return withTransaction(async (dbSession) => {
      const txn = await LedgerTransactionModel.findOne({
        _id: txnId,
        schoolId,
      }).session(dbSession);
      if (!txn) return null;

      if (txn.approvalStatus !== "PENDING") {
        throw new ConflictError(
          `Transaction is already ${txn.approvalStatus} and immutable.`,
          "IMMUTABLE_TRANSACTION"
        );
      }

      const invoice = await BillingInvoiceModel.findOne({
        _id: txn.invoiceId,
        schoolId,
      }).session(dbSession);
      if (!invoice) {
        throw new AuthError("Linked invoice not found.", 403, "NOT_FOUND");
      }

      txn.approvalStatus = "APPROVED";
      txn.approvedBy = session.userId as unknown as typeof txn.approvedBy;
      txn.paidAt = new Date();
      await txn.save({ session: dbSession });

      invoice.paidPaisa += txn.amountPaisa;
      invoice.status = invoice.paidPaisa >= invoice.totalPaisa ? "PAID" : "PARTIAL";
      await invoice.save({ session: dbSession });

      return { transaction: txn.toObject(), invoice: invoice.toObject() };
    });
  },

  /**
   * Idempotent BD payment gateway webhook handler (bKash/Nagad/SSLCommerz).
   * Verifies HMAC signature before touching DB and deduplicates by (schoolId, gatewayTxnId).
   */
  async processGatewayWebhook(
    rawBody: string,
    signatureHeader: string | null,
    timestampHeader: string | null = null
  ) {
    if (!isWebhookTimestampFresh(timestampHeader)) {
      throw new AuthError(
        "Stale or missing payment webhook timestamp.",
        401,
        "INVALID_WEBHOOK_TIMESTAMP"
      );
    }

    if (!verifyGatewayWebhookSignature(rawBody, signatureHeader)) {
      throw new AuthError("Invalid payment webhook signature.", 401, "INVALID_SIGNATURE");
    }

    const parsed = gatewayWebhookSchema.parse(JSON.parse(rawBody));

    return withTransaction(async (dbSession) => {
      const existing = await LedgerTransactionModel.findOne({
        schoolId: parsed.schoolId,
        gatewayTxnId: parsed.gatewayTxnId,
      }).session(dbSession);

      if (existing) {
        return { idempotentReplay: true, transaction: existing.toObject() };
      }

      const invoice = await BillingInvoiceModel.findOne({
        _id: parsed.invoiceId,
        schoolId: parsed.schoolId,
      }).session(dbSession);
      if (!invoice) {
        throw new AuthError("Invoice not found for webhook.", 403, "NOT_FOUND");
      }

      const receiptNumber = `GW-${parsed.gatewayProvider.toUpperCase()}-${Date.now()}`;
      const [txn] = await LedgerTransactionModel.create(
        [
          {
            schoolId: parsed.schoolId,
            invoiceId: invoice._id,
            studentId: invoice.studentId,
            receiptNumber,
            amountPaisa: parsed.amountPaisa,
            method: "GATEWAY",
            gatewayProvider: parsed.gatewayProvider,
            gatewayTxnId: parsed.gatewayTxnId,
            approvalStatus: "APPROVED",
            paidAt: new Date(),
          },
        ],
        { session: dbSession }
      );

      invoice.paidPaisa += parsed.amountPaisa;
      invoice.status = invoice.paidPaisa >= invoice.totalPaisa ? "PAID" : "PARTIAL";
      await invoice.save({ session: dbSession });

      return { idempotentReplay: false, transaction: txn.toObject() };
    });
  },
};
