import { NextResponse } from "next/server";

/**
 * Lightweight health check endpoint for deployment readiness.
 */
export async function GET() {
  return NextResponse.json(
    {
      success: true,
      data: {
        service: "school-diary",
        timezone: "Asia/Dhaka",
        currency: "BDT",
        status: "ok",
      },
    },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } }
  );
}
