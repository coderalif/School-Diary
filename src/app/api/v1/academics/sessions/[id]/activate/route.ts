import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { academicsService } from "@/modules/academics/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const activated = await academicsService.setActiveSession(id);
    if (!activated) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Session not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: activated });
  } catch (error) {
    return handleApiError(error);
  }
}
