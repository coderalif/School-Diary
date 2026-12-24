import { z } from "zod";

const integerPaisa = z
  .number()
  .int("Amount must be in integer paisa")
  .nonnegative("Amount cannot be negative");

export const createFeeStructureSchema = z.object({
  sessionId: z.string().trim().min(1),
  classId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(100),
  category: z.enum(["admission", "tuition", "exam", "transport", "other"]),
  amountPaisa: integerPaisa,
  frequency: z.enum(["one_time", "monthly", "term"]).default("monthly"),
});

export const createInvoiceSchema = z.object({
  sessionId: z.string().trim().min(1),
  studentId: z.string().trim().min(1),
  invoiceNumber: z.string().trim().min(3).max(40),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        amountPaisa: integerPaisa,
      })
    )
    .min(1),
  waiverPaisa: integerPaisa.default(0),
  finePaisa: integerPaisa.default(0),
  dueDate: z.coerce.date(),
});

export const recordManualPaymentSchema = z.object({
  invoiceId: z.string().trim().min(1),
  amountPaisa: z.number().int("Amount must be in integer paisa").positive(),
  method: z.enum(["CASH", "BANK_SLIP"]),
  slipReference: z.string().trim().max(100).optional(),
});

export const gatewayWebhookSchema = z.object({
  schoolId: z.string().trim().min(1),
  invoiceId: z.string().trim().min(1),
  gatewayProvider: z.enum(["bkash", "nagad", "sslcommerz"]),
  gatewayTxnId: z.string().trim().min(4).max(120),
  amountPaisa: z.number().int().positive(),
});

/**
 * Computes invoice total in integer paisa: sum(items) - waiver + fine, floored at 0.
 */
export function computeInvoiceTotalPaisa(
  items: { amountPaisa: number }[],
  waiverPaisa = 0,
  finePaisa = 0
): number {
  const subtotal = items.reduce((sum, item) => sum + item.amountPaisa, 0);
  return Math.max(0, subtotal - waiverPaisa + finePaisa);
}
