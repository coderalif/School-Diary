import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { requireSession } from "@/modules/identity/policy";
import { identityService } from "@/modules/identity/service";

export async function POST(request: NextRequest) {
  try {
    const session = await requireSession();
    const body = await request.json();
    const result = await identityService.changePassword(session, body);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
