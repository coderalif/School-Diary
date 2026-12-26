const BLOCKED_PATH_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/wp-login\.php/i,
  /^\/wp-admin/i,
  /^\/wp-content/i,
  /^\/xmlrpc\.php/i,
  /^\/phpmyadmin/i,
  /^\/cgi-bin/i,
];

const BAD_BOT_UA_PATTERN =
  /(sqlmap|nikto|nmap|masscan|zgrab|gobuster|dirbuster|nuclei|acunetix)/i;

const PROTECTED_PREFIXES = [
  "/super-admin",
  "/admin",
  "/teacher",
  "/accountant",
  "/parent",
  "/student",
  "/profile",
];

interface RateEntry {
  count: number;
  resetAt: number;
}

const apiBuckets = new Map<string, RateEntry>();
const API_WINDOW_MS = 60 * 1000;
const API_MAX_PER_MIN = 80;

export function isBlockedScannerPath(pathname: string): boolean {
  return BLOCKED_PATH_PATTERNS.some((re) => re.test(pathname));
}

export function isBlockedBotUserAgent(userAgent: string | null): boolean {
  if (!userAgent || !userAgent.trim()) return true;
  return BAD_BOT_UA_PATTERN.test(userAgent);
}

export function isProtectedDashboardPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function checkApiIpRateLimit(
  ip: string,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const key = ip.trim() || "unknown";
  const entry = apiBuckets.get(key);

  if (!entry || entry.resetAt <= now) {
    apiBuckets.set(key, { count: 1, resetAt: now + API_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= API_MAX_PER_MIN) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function clearApiIpRateLimits(): void {
  apiBuckets.clear();
}
