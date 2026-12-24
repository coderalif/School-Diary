import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { peopleService } from "@/modules/people/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const enrollment = await peopleService.promoteStudent(id, body);
    if (!enrollment) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Student not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: enrollment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
