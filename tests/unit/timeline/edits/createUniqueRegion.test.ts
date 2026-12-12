import { describe, expect, it } from "vitest";

import createUniqueRegion from "@/lib/timeline/edits/createUniqueRegion";

const range = { start: 0, end: 30 };

describe("createUniqueRegion", () => {
  it("names a region after where it starts", () => {
    expect(createUniqueRegion([], range).id).toBe("region-0");
  });

  it("numbers the name when another region still has it", () => {
    const trimmed = { id: "region-0", start: 40, end: 90 };
    expect(createUniqueRegion([trimmed], range).id).toBe("region-0-2");
    const second = { id: "region-0-2", start: 95, end: 99 };
    expect(createUniqueRegion([trimmed, second], range).id).toBe("region-0-3");
  });
});
