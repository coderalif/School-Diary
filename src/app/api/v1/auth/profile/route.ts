import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { requireSession } from "@/modules/identity/policy";
import { identityService } from "@/modules/identity/service";

export async function GET() {
  try {
    const session = await requireSession();
    const profile = await identityService.getProfile(session);
    return NextResponse.json({ success: true, data: profile });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireSession();
    const body = await request.json();
    const updated = await identityService.updateProfile(session, body);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
