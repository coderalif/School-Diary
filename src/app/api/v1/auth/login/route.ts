import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { identityService } from "@/modules/identity/service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor?.split(",")[0]?.trim() || "unknown";
    const userAgent = request.headers.get("user-agent") ?? undefined;

    const result = await identityService.login(body, { ipAddress, userAgent });
    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
