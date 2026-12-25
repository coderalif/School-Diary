import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { runStudyPlannerAgent } from "@/modules/ai/agents/study-planner";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await runStudyPlannerAgent(body);
    return NextResponse.json(
      { success: true, data: result },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
