import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { noticesService } from "@/modules/notices/service";

export async function GET() {
  try {
    const notices = await noticesService.listNotices();
    return NextResponse.json({ success: true, data: notices });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await noticesService.createNotice(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
