import { describe, expect, it } from "vitest";
import { createTimelineDocument, timelineReducer } from "@/lib/timeline/reducer";

const detectRegions = (ranges: readonly { start: number; end: number }[]) =>
  timelineReducer(createTimelineDocument(1000), { type: "replaceRegions", ranges });

const detected = detectRegions([
  { start: 0, end: 50 },
  { start: 400, end: 450 },
  { start: 600, end: 700 },
  { start: 950, end: 1000 },
]);

describe("rippleDelete", () => {
  it("keeps everything between regions marked for removal", () => {
    expect(timelineReducer(detected, { type: "rippleDelete" }).cuts).toEqual([
      { start: 50, end: 400 },
      { start: 450, end: 600 },
      { start: 700, end: 950 },
    ]);
  });

  it("keeps regions the user marked to keep", () => {
    const kept = timelineReducer(detected, { type: "toggleKeep", id: "region-400" });
    expect(timelineReducer(kept, { type: "rippleDelete" }).cuts).toEqual([
      { start: 50, end: 600 },
      { start: 700, end: 950 },
    ]);
  });

  it("does not change the regions, so undo can restore the marked timeline", () => {
    expect(timelineReducer(detected, { type: "rippleDelete" }).regions).toBe(detected.regions);
  });

  it("does nothing when nothing is marked for removal", () => {
    const empty = detectRegions([]);
    expect(timelineReducer(empty, { type: "rippleDelete" })).toBe(empty);
    const allKept = timelineReducer(detectRegions([{ start: 10, end: 20 }]), { type: "toggleKeep", id: "region-10" });
    expect(timelineReducer(allKept, { type: "rippleDelete" })).toBe(allKept);
  });

  it("refuses to remove the whole file", () => {
    const allSilent = detectRegions([{ start: 0, end: 1000 }]);
    expect(timelineReducer(allSilent, { type: "rippleDelete" })).toBe(allSilent);
  });

  it("does not cut twice", () => {
    const cut = timelineReducer(detected, { type: "rippleDelete" });
    expect(timelineReducer(cut, { type: "rippleDelete" })).toBe(cut);
  });
});
