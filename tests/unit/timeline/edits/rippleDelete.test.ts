import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

type Range = { start: number; end: number };

const detectRegions = (ranges: readonly Range[]) => {
  const action: TimelineAction = { type: "replaceRegions", ranges };
  return timelineReducer(createTimelineDocument(1000), action);
};

const rippleDelete = (document: TimelineDocument) => {
  return timelineReducer(document, { type: "rippleDelete" });
};

const deleteMarker = (document: TimelineDocument, id: string) => {
  return timelineReducer(document, { type: "deleteRegion", id });
};

const detected = detectRegions([
  {
    start: 0,
    end: 50,
  },
  {
    start: 400,
    end: 450,
  },
  {
    start: 600,
    end: 700,
  },
  {
    start: 950,
    end: 1000,
  },
]);

describe("rippleDelete", () => {
  it("keeps everything between the regions", () => {
    expect(rippleDelete(detected).cuts).toEqual([
      {
        start: 50,
        end: 400,
      },
      {
        start: 450,
        end: 600,
      },
      {
        start: 700,
        end: 950,
      },
    ]);
  });

  it("leaves in a silence whose marker was deleted", () => {
    const kept = deleteMarker(detected, "region-400");
    expect(rippleDelete(kept).cuts).toEqual([
      {
        start: 50,
        end: 600,
      },
      {
        start: 700,
        end: 950,
      },
    ]);
  });

  it("does not change the regions, so undo can restore them", () => {
    expect(rippleDelete(detected).regions).toBe(detected.regions);
  });

  it("does nothing when there's no silence to remove", () => {
    const empty = detectRegions([]);
    expect(rippleDelete(empty)).toBe(empty);
    const single = detectRegions([{ start: 10, end: 20 }]);
    const noneLeft = deleteMarker(single, "region-10");
    expect(rippleDelete(noneLeft)).toBe(noneLeft);
  });

  it("refuses to remove the whole file", () => {
    const allSilent = detectRegions([{ start: 0, end: 1000 }]);
    expect(rippleDelete(allSilent)).toBe(allSilent);
  });

  it("does not cut twice", () => {
    const cut = rippleDelete(detected);
    expect(rippleDelete(cut)).toBe(cut);
  });
});
