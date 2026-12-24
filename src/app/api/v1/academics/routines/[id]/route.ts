import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { routineService } from "@/modules/academics/routine-service";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await routineService.deleteSlot(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Routine slot not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
