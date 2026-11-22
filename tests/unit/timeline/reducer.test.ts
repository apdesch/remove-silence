import { describe, expect, it } from "vitest";
import { createTimelineDocument, timelineReducer, type TimelineDocument } from "@/lib/timeline/reducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    { start: 100, end: 200 },
    { start: 400, end: 450 },
  ],
});

describe("replaceRegions", () => {
  it("creates regions marked for removal with stable ids", () => {
    expect(detected.regions).toEqual([
      { id: "region-100", start: 100, end: 200, state: "remove" },
      { id: "region-400", start: 400, end: 450, state: "remove" },
    ]);
  });

  it("clears any previous cut", () => {
    const cutDocument: TimelineDocument = { ...detected, cuts: [{ start: 0, end: 100 }] };
    expect(timelineReducer(cutDocument, { type: "replaceRegions", ranges: [] }).cuts).toBeNull();
  });
});

describe("toggleKeep", () => {
  it("switches a region between remove and keep", () => {
    const kept = timelineReducer(detected, { type: "toggleKeep", id: "region-100" });
    expect(kept.regions[0]?.state).toBe("keep");
    expect(timelineReducer(kept, { type: "toggleKeep", id: "region-100" }).regions[0]?.state).toBe("remove");
  });

  it("leaves other regions untouched", () => {
    const kept = timelineReducer(detected, { type: "toggleKeep", id: "region-100" });
    expect(kept.regions[1]).toBe(detected.regions[1]);
  });
});

describe("deleteRegion", () => {
  it("removes the region marker", () => {
    const remaining = timelineReducer(detected, { type: "deleteRegion", id: "region-100" });
    expect(remaining.regions.map((region) => region.id)).toEqual(["region-400"]);
  });
});

describe("no-op actions keep the same document", () => {
  it("ignores unknown ids", () => {
    expect(timelineReducer(detected, { type: "toggleKeep", id: "missing" })).toBe(detected);
    expect(timelineReducer(detected, { type: "deleteRegion", id: "missing" })).toBe(detected);
  });

  it("ignores region edits after a ripple delete", () => {
    const cutDocument: TimelineDocument = { ...detected, cuts: [{ start: 0, end: 100 }] };
    expect(timelineReducer(cutDocument, { type: "toggleKeep", id: "region-100" })).toBe(cutDocument);
  });
});
