import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { billingService } from "@/modules/billing/service";

export async function GET() {
  try {
    const structures = await billingService.listFeeStructures();
    return NextResponse.json({ success: true, data: structures });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await billingService.createFeeStructure(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
