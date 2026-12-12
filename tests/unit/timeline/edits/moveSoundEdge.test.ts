import { describe, expect, it } from "vitest";

import type { SoundEdgeMove } from "@/lib/timeline/edits/moveSoundEdge";

import moveSoundEdge from "@/lib/timeline/edits/moveSoundEdge";

const regions = [
  { id: "region-100", start: 100, end: 200 },
  { id: "region-400", start: 400, end: 450 },
];

const middle = { start: 200, end: 400 };

const move = (change: SoundEdgeMove) => moveSoundEdge(regions, change, 1000);

describe("moveSoundEdge", () => {
  it("moves the silence beside the sound's start", () => {
    const moved = move({ ...middle, edge: "start", frame: 150.4 });
    expect(moved.frame).toBe(150);
    expect(moved.regions[0]).toMatchObject({ start: 100, end: 150 });
    expect(moved.created).toBeNull();
  });

  it("moves the silence beside the sound's end", () => {
    const moved = move({ ...middle, edge: "end", frame: 420 });
    expect(moved.regions[1]).toMatchObject({ start: 420, end: 450 });
  });

  it("stops where the silence or the sound reaches nothing", () => {
    const outward = move({ ...middle, edge: "start", frame: 20 });
    expect(outward.regions[0]).toMatchObject({ start: 100, end: 100 });
    const inward = move({ ...middle, edge: "start", frame: 900 });
    expect(inward.frame).toBe(400);
    expect(inward.regions[0]).toMatchObject({ start: 100, end: 400 });
  });

  it("creates a silence at the file's start or end", () => {
    const first = move({
      start: 0,
      end: 100,
      edge: "start",
      frame: 30,
    });
    expect(first.created).toEqual({ start: 0, end: 30 });
    expect(first.regions[0]).toEqual({ id: "region-0", start: 0, end: 30 });
    const last = move({
      start: 450,
      end: 1000,
      edge: "end",
      frame: 950,
    });
    expect(last.created).toEqual({ start: 950, end: 1000 });
    expect(last.regions[2]).toEqual({
      id: "region-950",
      start: 950,
      end: 1000,
    });
  });

  it("returns the same regions when nothing moves", () => {
    const still = move({ ...middle, edge: "start", frame: 200 });
    expect(still.regions).toBe(regions);
    const broken = move({ ...middle, edge: "end", frame: Number.NaN });
    expect(broken.regions).toBe(regions);
  });
});
