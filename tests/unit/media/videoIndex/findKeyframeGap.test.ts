import { describe, expect, it } from "vitest";

import findKeyframeGap from "@/lib/media/videoIndex/findKeyframeGap";

const timeBase = { numerator: 1, denominator: 1000 };

const table = (pts: readonly number[], keys: readonly number[]) => ({
  pts: Float64Array.from(pts),
  isKey: Uint8Array.from(pts.map((time) => (keys.includes(time) ? 1 : 0))),
});

describe("findKeyframeGap", () => {
  it("finds the widest stretch between keyframes", () => {
    const packets = table([0, 500, 1000, 1500, 4000, 4500], [0, 1000, 4000]);
    expect(findKeyframeGap({ timeBase, packets })).toBe(3);
  });

  it("counts from the last keyframe to the end", () => {
    const packets = table([0, 1000, 2000, 9500], [0, 1000]);
    expect(findKeyframeGap({ timeBase, packets })).toBe(8.5);
  });

  it("reads packets in decode order", () => {
    const packets = table([0, 2000, 1000, 4000, 3000], [0, 2000]);
    expect(findKeyframeGap({ timeBase, packets })).toBe(2);
  });

  it("uses the stream's time base", () => {
    const packets = table([0, 133_480], [0]);
    const rate = { numerator: 1, denominator: 12_800 };
    const seconds = findKeyframeGap({ timeBase: rate, packets });
    expect(seconds).toBeCloseTo(10.428, 3);
  });

  it("reads a three-hour index at 60 fps", () => {
    const pts = Array.from({ length: 648_000 }, (_, index) => index * 1000);
    const packets = table(pts, [0]);
    const rate = { numerator: 1, denominator: 60_000 };
    const seconds = findKeyframeGap({ timeBase: rate, packets });
    expect(seconds).toBeCloseTo(10_799.983, 3);
  });

  it("is null without keyframes", () => {
    const packets = table([0, 1000], []);
    expect(findKeyframeGap({ timeBase, packets })).toBeNull();
  });
});
