import { describe, expect, it } from "vitest";

import readTotalSamples from "@/lib/tape/readTotalSamples";

describe("readTotalSamples", () => {
  it("turns the file's size into stereo samples", () => {
    expect(readTotalSamples("bytes 0-383999/1920000")).toBe(480_000);
  });

  it("gives null for a missing or unknown size", () => {
    expect(readTotalSamples(null)).toBeNull();
    expect(readTotalSamples("bytes 0-99/*")).toBeNull();
  });
});
