import { describe, expect, it } from "vitest";

import readCookie from "@/lib/security/readCookie";

describe("readCookie", () => {
  it("finds one cookie among several", () => {
    const header = "theme=dark; lanToken=abc123; other=1";
    expect(readCookie(header, "lanToken")).toBe("abc123");
  });

  it("gives null when it's missing", () => {
    expect(readCookie("xlanToken=abc", "lanToken")).toBeNull();
    expect(readCookie(null, "lanToken")).toBeNull();
  });
});
