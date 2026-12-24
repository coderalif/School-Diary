import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { noticesService } from "@/modules/notices/service";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await noticesService.deleteNotice(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Notice not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: deleted });
  } catch (error) {
    return handleApiError(error);
  }
}
