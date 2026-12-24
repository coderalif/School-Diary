import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { dashboardService } from "@/modules/dashboard/service";

export async function GET() {
  try {
    const overview = await dashboardService.getOverview();
    return NextResponse.json({ success: true, data: overview });
  } catch (error) {
    return handleApiError(error);
  }
}
