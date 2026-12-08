import { describe, expect, it } from "vitest";

import isDiskFull from "@/lib/server/isDiskFull";

describe("isDiskFull", () => {
  it("knows Node's ENOSPC error", () => {
    const error = Object.assign(new Error("write failed"), { code: "ENOSPC" });
    expect(isDiskFull(error)).toBe(true);
  });

  it("knows ffmpeg's message for it", () => {
    const stderr = "out.wav: No space left on device\n";
    expect(isDiskFull(stderr)).toBe(true);
  });

  it("leaves other failures alone", () => {
    const denied = Object.assign(new Error("denied"), { code: "EACCES" });
    expect(isDiskFull(denied)).toBe(false);
    expect(isDiskFull("Invalid data found when processing input")).toBe(false);
    expect(isDiskFull(null)).toBe(false);
  });
});
