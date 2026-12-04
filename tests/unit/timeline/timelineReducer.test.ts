import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const detected = timelineReducer(createTimelineDocument(1000), {
  type: "replaceRegions",
  ranges: [
    {
      start: 100,
      end: 200,
    },
    {
      start: 400,
      end: 450,
    },
  ],
});
const cutDocument: TimelineDocument = {
  ...detected,
  cuts: [{ start: 0, end: 100 }],
};

const toggleKeep = (document: TimelineDocument, id: string) => {
  return timelineReducer(document, { type: "toggleKeep", id });
};

const deleteRegion = (document: TimelineDocument, id: string) => {
  return timelineReducer(document, { type: "deleteRegion", id });
};

describe("replaceRegions", () => {
  it("creates regions marked for removal with stable ids", () => {
    expect(detected.regions).toEqual([
      {
        id: "region-100",
        start: 100,
        end: 200,
        state: "remove",
      },
      {
        id: "region-400",
        start: 400,
        end: 450,
        state: "remove",
      },
    ]);
  });

  it("clears any previous cut", () => {
    const action: TimelineAction = { type: "replaceRegions", ranges: [] };
    expect(timelineReducer(cutDocument, action).cuts).toBeNull();
  });
});

describe("toggleKeep", () => {
  it("switches a region between remove and keep", () => {
    const kept = toggleKeep(detected, "region-100");
    expect(kept.regions[0]?.state).toBe("keep");
    expect(toggleKeep(kept, "region-100").regions[0]?.state).toBe("remove");
  });

  it("leaves other regions untouched", () => {
    const kept = toggleKeep(detected, "region-100");
    expect(kept.regions[1]).toBe(detected.regions[1]);
  });
});

describe("deleteRegion", () => {
  it("removes the region marker", () => {
    const remaining = deleteRegion(detected, "region-100");
    const ids = remaining.regions.map((region) => region.id);
    expect(ids).toEqual(["region-400"]);
  });
});

describe("no-op actions keep the same document", () => {
  it("ignores unknown ids", () => {
    expect(toggleKeep(detected, "missing")).toBe(detected);
    expect(deleteRegion(detected, "missing")).toBe(detected);
  });

  it("ignores region edits after a ripple delete", () => {
    expect(toggleKeep(cutDocument, "region-100")).toBe(cutDocument);
  });
});
