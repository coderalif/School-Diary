import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { runClassroomBriefAgent } from "@/modules/ai/agents/classroom-brief";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await runClassroomBriefAgent(body);
    return NextResponse.json(
      { success: true, data: result },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
