import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { examsService } from "@/modules/exams/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const examId = searchParams.get("examId");
    const studentId = searchParams.get("studentId") ?? undefined;
    if (!examId) {
      return NextResponse.json(
        { success: false, error: { code: "BAD_REQUEST", message: "examId is required." } },
        { status: 400 }
      );
    }
    const report = await examsService.getReportCard(examId, studentId);
    if (!report) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Report card not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: report });
  } catch (error) {
    return handleApiError(error);
  }
}
