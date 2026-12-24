import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { academicsService } from "@/modules/academics/service";

export async function GET() {
  try {
    const shifts = await academicsService.listShifts();
    return NextResponse.json({ success: true, data: shifts });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await academicsService.createShift(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
