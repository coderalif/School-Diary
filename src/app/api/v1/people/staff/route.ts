import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { peopleService } from "@/modules/people/service";

export async function GET() {
  try {
    const staff = await peopleService.listStaff();
    return NextResponse.json({ success: true, data: staff });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const created = await peopleService.createStaff(body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
