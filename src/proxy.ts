import { NextResponse, type NextRequest } from "next/server";
import {
  checkApiIpRateLimit,
  isBlockedBotUserAgent,
  isBlockedScannerPath,
  isProtectedDashboardPath,
} from "@/lib/security/bot-shield";
import { SESSION_COOKIE_NAME } from "@/modules/identity/token";

/**
 * Edge/Proxy request shield to stop vulnerability scanners, aggressive bots,
 * and unauthenticated dashboard crawls before they invoke DB queries or serverless compute.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isBlockedScannerPath(pathname)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (pathname.startsWith("/api/v1/")) {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > 1_048_576) {
      return NextResponse.json(
        { success: false, error: { code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds 1MB limit." } },
        { status: 413 }
      );
    }

    const ua = request.headers.get("user-agent");
    // Allow payment gateway webhooks even if provider omits standard browser UA
    if (pathname !== "/api/v1/billing/webhook" && isBlockedBotUserAgent(ua)) {
      return NextResponse.json(
        { success: false, error: { code: "BOT_BLOCKED", message: "Forbidden." } },
        { status: 403 }
      );
    }

    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "unknown";
    const rate = checkApiIpRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "RATE_LIMITED", message: "Too many requests." },
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }
  }

  // Fast pre-check: redirect unauthenticated visitors away from role portals
  // before hitting Server Components or MongoDB. Full HMAC + DB check still runs in layouts.
  if (isProtectedDashboardPath(pathname)) {
    const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
    if (!hasCookie) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
