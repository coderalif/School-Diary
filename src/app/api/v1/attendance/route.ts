import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { attendanceService } from "@/modules/attendance/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const records = await attendanceService.listAttendance({
      sessionId: searchParams.get("sessionId") ?? undefined,
      classId: searchParams.get("classId") ?? undefined,
      sectionId: searchParams.get("sectionId") ?? undefined,
      dateKey: searchParams.get("dateKey") ?? undefined,
      studentId: searchParams.get("studentId") ?? undefined,
    });
    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await attendanceService.markClassAttendance(body);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
