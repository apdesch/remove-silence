import { describe, expect, it } from "vitest";

import planRun from "@/lib/reverse/planRun";
import sortByPresentation from "@/lib/reverse/sortByPresentation";

const indexOf = (
  pts: readonly number[],
  keys: readonly number[],
  hiddenFrames = 0,
) => {
  const count = pts.length;
  const packets = {
    pts: Float64Array.from(pts),
    pos: Float64Array.from({ length: count }, (_, at) => 1000 + at * 100),
    size: Uint32Array.from({ length: count }, () => 90),
    isKey: Uint8Array.from({ length: count }, (_, at) => {
      return Number(keys.includes(at));
    }),
    hiddenFrames,
  };
  return { packets, order: sortByPresentation(packets) };
};

describe("planRun", () => {
  it("runs from the keyframe before to the frame, in one byte range", () => {
    const index = indexOf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 5]);
    expect(planRun(index, 7)).toEqual({
      firstPacket: 5,
      lastPacket: 7,
      byteStart: 1500,
      byteEnd: 1790,
      firstFrame: 5,
      lastFrame: 7,
      keptFrames: [7, 6, 5],
    });
  });

  it("takes in the B-frames a reference frame is decoded before", () => {
    // Decode order I P B B P B B; frame 3 is the first P.
    const index = indexOf([0, 3, 1, 2, 6, 4, 5], [0]);
    const run = planRun(index, 3);
    expect(run?.firstPacket).toBe(0);
    expect(run?.lastPacket).toBe(3);
    expect(run?.keptFrames).toEqual([3, 2, 1, 0]);
  });

  it("keeps every nth frame of a long GOP, the frame asked for first", () => {
    const pts = Array.from({ length: 1000 }, (_, at) => at);
    const run = planRun(indexOf(pts, [0]), 999);
    expect(run?.keptFrames.length).toBe(200);
    expect(run?.keptFrames.slice(0, 3)).toEqual([999, 994, 989]);
  });

  it("decodes from a hidden keyframe but keeps only shown frames", () => {
    const run = planRun(indexOf([-2, -1, 0, 1], [0], 2), 1);
    expect(run?.firstPacket).toBe(0);
    expect(run?.lastPacket).toBe(3);
    expect(run?.keptFrames).toEqual([1, 0]);
  });

  it("gives null for a frame past the end", () => {
    expect(planRun(indexOf([0, 1], [0]), 5)).toBeNull();
  });
});
