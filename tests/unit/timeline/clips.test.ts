import { describe, expect, it } from "vitest";
import replacePresent from "@/lib/history/replacePresent";
import createHistory from "@/lib/history/createHistory";
import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import findClips from "@/lib/timeline/findClips";
import timelineReducer, {
  type TimelineAction,
} from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

describe("findClips", () => {
  it("returns the audio between, before and after the regions", () => {
    expect(findClips(detected.regions, 1000)).toEqual([
      { start: 0, end: 100 },
      { start: 200, end: 400 },
      { start: 450, end: 1000 },
    ]);
  });

  it("leaves out empty gaps where regions touch", () => {
    const touching = timelineReducer(createTimelineDocument(300), {
      type: "replaceRegions",
      ranges: [
        { start: 0, end: 100 },
        { start: 100, end: 300 },
      ],
    });
    expect(findClips(touching.regions, 300)).toEqual([]);
  });
});

describe("removeClip", () => {
  it("marks an exact clip for removal without touching neighbours", () => {
    const next = timelineReducer(detected, {
      type: "removeClip",
      start: 200,
      end: 400,
    });
    expect(next.regions.map(({ start, end }) => ({ start, end }))).toEqual([
      { start: 100, end: 200 },
      { start: 200, end: 400 },
      { start: 400, end: 450 },
    ]);
  });

  it("refuses anything that isn't exactly a clip", () => {
    const overlapping: TimelineAction = {
      type: "removeClip",
      start: 150,
      end: 400,
    };
    expect(timelineReducer(detected, overlapping)).toBe(detected);
  });
});

describe("replacePresent", () => {
  it("changes the present without adding an undo step", () => {
    const history = replacePresent(createHistory(1), 2);
    expect(history).toEqual({ past: [], present: 2, future: [] });
  });
});
