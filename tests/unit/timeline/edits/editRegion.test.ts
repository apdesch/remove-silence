import { describe, expect, it } from "vitest";

import createTimelineDocument from "@/lib/timeline/createTimelineDocument";
import timelineReducer from "@/lib/timeline/timelineReducer";

const added = timelineReducer(createTimelineDocument(1000), {
  type: "addRegion",
  frame: 500,
  frames: 100,
});

describe("editRegion and added regions", () => {
  it("forgets an added region when its marker is deleted", () => {
    const deleted = timelineReducer(added, {
      type: "deleteRegion",
      id: "region-500",
    });
    expect(deleted.added).toEqual([]);
  });

  it("keeps only what a trim leaves of an added region", () => {
    const trimmed = timelineReducer(added, {
      type: "trimRegion",
      id: "region-500",
      edge: "end",
      frame: 550,
    });
    expect(trimmed.added).toEqual([{ start: 500, end: 550 }]);
  });
});
