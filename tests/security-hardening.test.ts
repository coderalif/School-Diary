import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkApiIpRateLimit,
  clearApiIpRateLimits,
  isBlockedBotUserAgent,
  isBlockedScannerPath,
  isProtectedDashboardPath,
} from "../src/lib/security/bot-shield.ts";

describe("Security Hardening — Bot Shield & Rate Limiting", () => {
  it("blocks common vulnerability scanner paths", () => {
    assert.equal(isBlockedScannerPath("/.env"), true);
    assert.equal(isBlockedScannerPath("/.git/config"), true);
    assert.equal(isBlockedScannerPath("/wp-login.php"), true);
    assert.equal(isBlockedScannerPath("/login"), false);
  });

  it("blocks empty or known scanner User-Agents", () => {
    assert.equal(isBlockedBotUserAgent(null), true);
    assert.equal(isBlockedBotUserAgent("sqlmap/1.7"), true);
    assert.equal(isBlockedBotUserAgent("Mozilla/5.0 Chrome/125.0"), false);
  });

  it("identifies protected role dashboard prefixes", () => {
    assert.equal(isProtectedDashboardPath("/admin/students"), true);
    assert.equal(isProtectedDashboardPath("/teacher"), true);
    assert.equal(isProtectedDashboardPath("/login"), false);
  });

  it("rate limits excessive per-IP API requests", () => {
    clearApiIpRateLimits();
    const ip = "198.51.100.42";
    const now = 1_000_000;
    for (let i = 0; i < 80; i += 1) {
      assert.equal(checkApiIpIp(ip, now).allowed, true);
    }
    const blocked = checkApiIpIp(ip, now);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
    clearApiIpRateLimits();
  });
});

function checkApiIpIp(ip: string, now: number) {
  return checkApiIpRateLimit(ip, now);
}
