import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "sd_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET ?? process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set (min 16 chars) in production.");
    }
    return "dev-only-insecure-session-secret-change-me";
  }
  return secret;
}

/**
 * Hashes the raw token with SHA-256 before storing in MongoDB so a DB read
 * cannot be used to reconstruct valid session cookies.
 */
export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Generates an opaque 32-byte random token and signs it with HMAC-SHA256.
 */
export function createSignedSessionToken(): {
  rawToken: string;
  signedToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("hex");

  return {
    rawToken,
    signedToken: `${rawToken}.${signature}`,
    tokenHash: hashSessionToken(rawToken),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  };
}

/**
 * Verifies the HMAC signature in constant time and returns the raw token if valid.
 */
export function verifySignedSessionToken(signedToken: string): string | null {
  const parts = signedToken.split(".");
  if (parts.length !== 2) return null;

  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("hex");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;

  return crypto.timingSafeEqual(providedBuf, expectedBuf) ? rawToken : null;
}
