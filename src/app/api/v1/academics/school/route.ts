import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { academicsService } from "@/modules/academics/service";

export async function GET() {
  try {
    const profile = await academicsService.getSchoolProfile();
    return NextResponse.json({ success: true, data: profile });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const updated = await academicsService.updateSchoolProfile(body);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
