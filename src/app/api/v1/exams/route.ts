import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { examsService } from "@/modules/exams/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const exams = await examsService.listExams(searchParams.get("sessionId") ?? undefined);
    return NextResponse.json({ success: true, data: exams });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await examsService.createExam(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
