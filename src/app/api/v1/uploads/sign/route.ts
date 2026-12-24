import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { handleApiError } from "@/lib/http";
import { requirePermission } from "@/modules/identity/policy";
import { signUploadSchema } from "@/modules/academics/schema";

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("update", "school");
    const body = await request.json();
    signUploadSchema.parse(body);

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CLOUDINARY_NOT_CONFIGURED",
            message: "Cloudinary environment variables are not configured.",
          },
        },
        { status: 503 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `school-diary/${session.activeSchoolId ?? "platform"}`;
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    return NextResponse.json({
      success: true,
      data: {
        cloudName,
        apiKey,
        timestamp,
        folder,
        signature,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
