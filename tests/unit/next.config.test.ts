import { describe, expect, it, vi } from "vitest";

describe("next.config", () => {
  it("turns Next.js telemetry off", async () => {
    vi.stubEnv("NEXT_TELEMETRY_DISABLED", "");
    await import("@/next.config");
    expect(process.env.NEXT_TELEMETRY_DISABLED).toBe("1");
    vi.unstubAllEnvs();
  });
});
