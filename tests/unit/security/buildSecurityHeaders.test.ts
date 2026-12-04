import { describe, expect, it } from "vitest";

import buildSecurityHeaders from "@/lib/security/buildSecurityHeaders";

const headerValue = (isDevelopment: boolean, key: string) => {
  const headers = buildSecurityHeaders(isDevelopment);
  return headers.find((header) => header.key === key)?.value ?? "";
};

const policy = (isDevelopment: boolean) => {
  return headerValue(isDevelopment, "Content-Security-Policy");
};

describe("buildSecurityHeaders", () => {
  it("forbids embedding the app in other sites' frames", () => {
    expect(policy(false)).toContain("frame-ancestors 'none'");
    expect(headerValue(false, "X-Frame-Options")).toBe("DENY");
  });

  it("only talks to and loads media from this app", () => {
    expect(policy(false)).toContain("connect-src 'self'");
    expect(policy(false)).toContain("media-src 'self' blob:");
    expect(policy(false)).toContain("object-src 'none'");
  });

  it("allows eval only in development", () => {
    expect(policy(true)).toContain("'unsafe-eval'");
    expect(policy(false)).not.toContain("'unsafe-eval'");
  });

  it("never upgrades requests to https, which would break 127.0.0.1", () => {
    expect(policy(false)).not.toContain("upgrade-insecure-requests");
    expect(policy(true)).not.toContain("upgrade-insecure-requests");
  });

  it("stops type sniffing and referrers", () => {
    expect(headerValue(false, "X-Content-Type-Options")).toBe("nosniff");
    expect(headerValue(false, "Referrer-Policy")).toBe("no-referrer");
  });
});
