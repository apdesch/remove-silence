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

const deleteRegion = (document: TimelineDocument, id: string) => {
  return timelineReducer(document, { type: "deleteRegion", id });
};

describe("replaceRegions", () => {
  it("creates a region for each silence, with stable ids", () => {
    expect(detected.regions).toEqual([
      {
        id: "region-100",
        start: 100,
        end: 200,
      },
      {
        id: "region-400",
        start: 400,
        end: 450,
      },
    ]);
  });

  it("clears any previous cut", () => {
    const action: TimelineAction = { type: "replaceRegions", ranges: [] };
    expect(timelineReducer(cutDocument, action).cuts).toBeNull();
  });
});

describe("deleteRegion", () => {
  it("removes the region marker", () => {
    const remaining = deleteRegion(detected, "region-100");
    const ids = remaining.regions.map((region) => region.id);
    expect(ids).toEqual(["region-400"]);
  });

  it("leaves other regions untouched", () => {
    const remaining = deleteRegion(detected, "region-100");
    expect(remaining.regions[0]).toBe(detected.regions[1]);
  });
});

describe("no-op actions keep the same document", () => {
  it("ignores unknown ids", () => {
    expect(deleteRegion(detected, "missing")).toBe(detected);
  });

  it("ignores region edits after a ripple delete", () => {
    expect(deleteRegion(cutDocument, "region-100")).toBe(cutDocument);
  });
});
