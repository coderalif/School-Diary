import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { academicsService } from "@/modules/academics/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId") ?? undefined;
    const subjects = await academicsService.listSubjects(classId);
    return NextResponse.json({ success: true, data: subjects });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await academicsService.createSubject(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
