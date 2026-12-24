import mongoose, { Schema, type InferSchemaType } from "mongoose";

const invoiceItemSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    amountPaisa: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Monetary amounts must be stored in integer paisa.",
      },
    },
  },
  { _id: false }
);

const invoiceSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    sessionId: { type: Schema.Types.ObjectId, ref: "AcademicSession", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    invoiceNumber: { type: String, required: true, trim: true },
    items: { type: [invoiceItemSchema], required: true },
    discountPaisa: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    totalPaisa: { type: Number, required: true, min: 0, validate: Number.isInteger },
    paidPaisa: { type: Number, default: 0, min: 0, validate: Number.isInteger },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["unpaid", "partial", "paid", "cancelled"],
      default: "unpaid",
    },
  },
  { timestamps: true }
);

invoiceSchema.index({ schoolId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ schoolId: 1, studentId: 1, status: 1 });

const paymentSchema = new Schema(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    invoiceId: { type: Schema.Types.ObjectId, ref: "Invoice", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    receiptNumber: { type: String, required: true, trim: true },
    amountPaisa: { type: Number, required: true, min: 1, validate: Number.isInteger },
    method: {
      type: String,
      enum: ["cash", "bank_slip", "webhook"],
      required: true,
    },
    slipReference: { type: String, trim: true },
    slipUrl: { type: String },
    // Ensures payment gateway webhooks are strictly idempotent per school.
    idempotencyKey: { type: String, trim: true },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

paymentSchema.index({ schoolId: 1, receiptNumber: 1 }, { unique: true });
paymentSchema.index(
  { schoolId: 1, idempotencyKey: 1 },
  { unique: true, sparse: true }
);

export type InvoiceDoc = InferSchemaType<typeof invoiceSchema>;
export type PaymentDoc = InferSchemaType<typeof paymentSchema>;

export const InvoiceModel =
  mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
export const PaymentModel =
  mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
