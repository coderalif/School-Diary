import mongoose, { Schema, type InferSchemaType } from "mongoose";

const feeStructureSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    classId: { type: Schema.Types.ObjectId, ref: "AcademicClass", required: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["admission", "tuition", "exam", "transport", "other"],
      required: true,
    },
    amountPaisa: { type: Number, required: true, min: 0, validate: Number.isInteger },
    frequency: {
      type: String,
      enum: ["one_time", "monthly", "term"],
      default: "monthly",
    },
  },
  { timestamps: true, collection: "fee_structures" }
);

feeStructureSchema.index({ schoolId: 1, sessionId: 1, classId: 1 });

const billingInvoiceItemSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    amountPaisa: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { _id: false }
);

const billingInvoiceSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true },
    invoiceNumber: { type: String, required: true, trim: true },
    items: { type: [billingInvoiceItemSchema], required: true },
    waiverPaisa: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    finePaisa: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    totalPaisa: { type: Number, required: true, min: 0, validate: Number.isInteger },
    paidPaisa: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["UNPAID", "PARTIAL", "PAID", "CANCELLED"],
      default: "UNPAID",
      required: true,
    },
  },
  { timestamps: true, collection: "billing_invoices" }
);

billingInvoiceSchema.index({ schoolId: 1, invoiceNumber: 1 }, { unique: true });
billingInvoiceSchema.index({ schoolId: 1, studentId: 1, status: 1 });

const ledgerTransactionSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "BillingInvoice", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "StudentProfile", required: true },
    receiptNumber: { type: String, required: true, trim: true },
    amountPaisa: { type: Number, required: true, min: 1, validate: Number.isInteger },
    method: {
      type: String,
      enum: ["CASH", "BANK_SLIP", "GATEWAY"],
      required: true,
    },
    gatewayProvider: { type: String, enum: ["bkash", "nagad", "sslcommerz"] },
    gatewayTxnId: { type: String, trim: true },
    slipReference: { type: String, trim: true },
    approvalStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      required: true,
    },
    approvedBy: { type: Schema.Types.ObjectId, ref: "IdentityUser" },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "ledger_transactions" }
);

ledgerTransactionSchema.index({ schoolId: 1, receiptNumber: 1 }, { unique: true });
// Guarantees idempotent payment gateway webhook processing per school.
ledgerTransactionSchema.index(
  { schoolId: 1, gatewayTxnId: 1 },
  { unique: true, sparse: true }
);
ledgerTransactionSchema.index({ schoolId: 1, invoiceId: 1, approvalStatus: 1 });

export type FeeStructureDoc = InferSchemaType<typeof feeStructureSchema>;
export type BillingInvoiceDoc = InferSchemaType<typeof billingInvoiceSchema>;
export type LedgerTransactionDoc = InferSchemaType<typeof ledgerTransactionSchema>;

export const FeeStructureModel =
  mongoose.models.FeeStructure ||
  mongoose.model("FeeStructure", feeStructureSchema);
export const BillingInvoiceModel =
  mongoose.models.BillingInvoice ||
  mongoose.model("BillingInvoice", billingInvoiceSchema);
export const LedgerTransactionModel =
  mongoose.models.LedgerTransaction ||
  mongoose.model("LedgerTransaction", ledgerTransactionSchema);
