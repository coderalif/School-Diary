interface AttemptBucket {
  count: number;
  resetAt: number;
}

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// In-memory store suitable for single-node / initial Vercel preview; swap to Redis for multi-region scale.
const buckets = new Map<string, AttemptBucket>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

function makeKey(ip: string, identifier: string): string {
  return `${ip.trim()}::${identifier.trim().toLowerCase()}`;
}

export function checkLoginRateLimit(ip: string, identifier: string): RateLimitResult {
  const key = makeKey(ip, identifier);
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLoginAttempt(ip: string, identifier: string): void {
  const key = makeKey(ip, identifier);
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  entry.count += 1;
}

export function clearLoginRateLimit(ip: string, identifier: string): void {
  buckets.delete(makeKey(ip, identifier));
}
