import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/http";
import { requireSession } from "@/modules/identity/policy";

export async function GET() {
  try {
    const session = await requireSession();
    return NextResponse.json({
      success: true,
      data: {
        userId: session.userId,
        name: session.name,
        nameBn: session.nameBn,
        avatarUrl: session.avatarUrl,
        role: session.role,
        activeSchoolId: session.activeSchoolId,
        membershipStatus: session.membershipStatus,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
