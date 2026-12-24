import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { SESSION_COOKIE_NAME } from "@/modules/identity/session";
import { identityService } from "@/modules/identity/service";

export async function POST(request: NextRequest) {
  try {
    const signedToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    await identityService.logout(signedToken);
    return NextResponse.json({ success: true, data: { loggedOut: true } });
  } catch (error) {
    return handleApiError(error);
  }
}
