import { describe, expect, it } from "vitest";

import decodeScrubPcm from "@/lib/tape/decodeScrubPcm";

describe("decodeScrubPcm", () => {
  it("splits interleaved 16-bit stereo into two float channels", () => {
    const pcm = new Int16Array([16_384, -32_768, 0, 32_767]);
    const { left, right } = decodeScrubPcm(pcm.buffer);
    expect([...left]).toEqual([0.5, 0]);
    expect(right[0]).toBe(-1);
    expect(right[1]).toBeCloseTo(1, 4);
  });

  it("ignores a trailing partial sample", () => {
    expect(decodeScrubPcm(new ArrayBuffer(6)).left.length).toBe(1);
  });
});
