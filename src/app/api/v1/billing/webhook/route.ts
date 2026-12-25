import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { billingService } from "@/modules/billing/service";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-webhook-signature");
    const timestamp = request.headers.get("x-webhook-timestamp");
    const result = await billingService.processGatewayWebhook(
      rawBody,
      signature,
      timestamp
    );
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
