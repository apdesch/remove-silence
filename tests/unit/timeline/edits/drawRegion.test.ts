import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";

import drawRegion from "@/lib/timeline/edits/drawRegion";

const document: TimelineDocument = {
  totalFrames: 1000,
  regions: [
    { id: "region-100", start: 100, end: 200 },
    { id: "region-400", start: 400, end: 450 },
  ],
  added: [],
};

const draw = (start: number, end: number, from = document) => {
  return drawRegion(from, { type: "drawRegion", start, end });
};

describe("drawRegion", () => {
  it("adds a silence on the sound and keeps it as yours", () => {
    const result = draw(250, 310);
    expect(result.regions).toEqual([
      { id: "region-100", start: 100, end: 200 },
      { id: "region-250", start: 250, end: 310 },
      { id: "region-400", start: 400, end: 450 },
    ]);
    expect(result.added).toEqual([{ start: 250, end: 310 }]);
  });

  it("rounds to whole frames and stops at the file's ends", () => {
    expect(draw(900.4, 1200).regions.at(-1)).toEqual({
      id: "region-900",
      start: 900,
      end: 1000,
    });
    expect(draw(-30, 49.6).regions[0]).toEqual({
      id: "region-0",
      start: 0,
      end: 50,
    });
  });

  it("joins a silence it touches; the left one keeps its id", () => {
    expect(draw(200, 260).regions[0]).toEqual({
      id: "region-100",
      start: 100,
      end: 260,
    });
    expect(draw(300, 400).regions[1]).toEqual({
      id: "region-300",
      start: 300,
      end: 450,
    });
  });

  it("joins the silences on both sides into one", () => {
    expect(draw(200, 400).regions).toEqual([
      { id: "region-100", start: 100, end: 450 },
    ]);
  });

  it("does nothing when empty or over a silence", () => {
    expect(draw(300, 300)).toBe(document);
    expect(draw(150, 250)).toBe(document);
    expect(draw(420, 430)).toBe(document);
  });
});
