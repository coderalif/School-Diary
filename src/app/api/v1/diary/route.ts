import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { diaryService } from "@/modules/diary/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const entries = await diaryService.listEntries({
      sessionId: searchParams.get("sessionId") ?? undefined,
      classId: searchParams.get("classId") ?? undefined,
      sectionId: searchParams.get("sectionId") ?? undefined,
      dateKey: searchParams.get("dateKey") ?? undefined,
    });
    return NextResponse.json({ success: true, data: entries });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await diaryService.createEntry(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
