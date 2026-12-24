import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { billingService } from "@/modules/billing/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await billingService.approveManualPayment(id);
    if (!result) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Transaction not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
