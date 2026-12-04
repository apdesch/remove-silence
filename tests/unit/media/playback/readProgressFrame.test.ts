import { describe, expect, it } from "vitest";

import readProgressFrame from "@/lib/media/playback/readProgressFrame";

describe("readProgressFrame", () => {
  it("reads the last frame in the chunk", () => {
    const text = "frame=10\nfps=50\nprogress=continue\nframe=24\n";
    expect(readProgressFrame(text)).toBe(24);
  });

  it("skips a line cut off at the end of the chunk", () => {
    expect(readProgressFrame("frame=10\nframe=3")).toBe(10);
  });

  it("gives null when the chunk has no frame line", () => {
    expect(readProgressFrame("progress=end\n")).toBeNull();
  });
});
