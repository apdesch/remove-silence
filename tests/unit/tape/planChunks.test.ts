import { describe, expect, it } from "vitest";

import planChunks from "@/lib/tape/planChunks";

const hour = 48_000 * 3600;

const indexes = (position: number, direction: number) => {
  const plan = planChunks({
    position,
    direction,
    totalSamples: hour,
    held: [],
  });
  return plan.fetch.map((chunk) => chunk.index);
};

describe("planChunks", () => {
  it("fetches the current chunk, three ahead, then one behind", () => {
    expect(indexes(5 * 96_000 + 10, 1)).toEqual([5, 6, 7, 8, 4]);
    expect(indexes(5 * 96_000 + 10, -1)).toEqual([5, 4, 3, 2, 6]);
    expect(indexes(5 * 96_000 + 10, 0)).toEqual([5, 6, 4]);
  });

  it("stays inside the file and cuts the last chunk short", () => {
    expect(indexes(0, -1)).toEqual([0, 1]);
    const plan = planChunks({
      position: 200_000,
      direction: 1,
      totalSamples: 250_000,
      held: [],
    });
    const behind = { index: 1, start: 96_000, end: 192_000 };
    expect(plan.fetch.at(-1)).toEqual(behind);
    expect(plan.fetch.map((chunk) => chunk.end)).toContain(250_000);
  });

  it("skips held chunks and drops the farthest to stay within ten", () => {
    // Held chunks are named by their first sample, as the worklet keys them.
    const held = [0, 1, 2, 3, 4, 5, 6, 20, 21, 22].map((at) => at * 96_000);
    const plan = planChunks({
      position: 20 * 96_000,
      direction: 1,
      totalSamples: hour,
      held,
    });
    expect(plan.fetch.map((chunk) => chunk.index)).toEqual([23, 19]);
    expect(plan.drop).toEqual([0, 96_000]);
  });
});
