import crypto from "node:crypto";

const DEFAULT_MAX_SKEW_MS = 5 * 60 * 1000; // 5-minute replay window

/**
 * Verifies payment gateway webhook timestamp is present and within +/- 5 minutes
 * to reject replayed historical webhook requests.
 */
export function isWebhookTimestampFresh(
  timestampHeader: string | null,
  nowMs = Date.now(),
  maxSkewMs = DEFAULT_MAX_SKEW_MS
): boolean {
  if (!timestampHeader || !timestampHeader.trim()) return false;
  const raw = timestampHeader.trim();
  const numeric = Number(raw);
  let eventMs: number;

  if (Number.isFinite(numeric)) {
    // Support both Unix seconds (10 digits) and milliseconds (13 digits)
    eventMs = numeric < 1e12 ? numeric * 1000 : numeric;
  } else {
    eventMs = Date.parse(raw);
  }

  if (!Number.isFinite(eventMs)) return false;
  return Math.abs(nowMs - eventMs) <= maxSkewMs;
}

/**
 * Verifies payment gateway webhook HMAC-SHA256 signature in constant time.
 */
export function verifyGatewayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined = process.env.PAYMENT_WEBHOOK_SECRET
): boolean {
  if (!secret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const providedBuf = Buffer.from(signatureHeader.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (providedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
