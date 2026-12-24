import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { examsService } from "@/modules/exams/service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await examsService.enterMarks(body);
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
