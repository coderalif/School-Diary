import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { routineService } from "@/modules/academics/routine-service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slots = await routineService.listRoutine({
      sessionId: searchParams.get("sessionId") ?? undefined,
      classId: searchParams.get("classId") ?? undefined,
      sectionId: searchParams.get("sectionId") ?? undefined,
      teacherId: searchParams.get("teacherId") ?? undefined,
    });
    return NextResponse.json({ success: true, data: slots });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await routineService.createSlot(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
