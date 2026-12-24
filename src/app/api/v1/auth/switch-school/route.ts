import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { getOptionalSession } from "@/modules/identity/policy";
import { identityService } from "@/modules/identity/service";

export async function POST(request: NextRequest) {
  try {
    const session = await getOptionalSession();
    const body = await request.json();
    const result = await identityService.switchSchool(session, body);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
