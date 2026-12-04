import { describe, expect, it } from "vitest";

import detectPlatform from "@/lib/shortcuts/detectPlatform";

describe("detectPlatform", () => {
  it("uses ⌘ on Apple devices and Ctrl elsewhere", () => {
    const macOS = "Mozilla/5.0 (Macintosh; Intel Mac OS X)";
    expect(detectPlatform(macOS)).toBe("mac");
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)")).toBe(
      "mac",
    );
    expect(detectPlatform("Mozilla/5.0 (X11; Linux x86_64)")).toBe("other");
  });
});
