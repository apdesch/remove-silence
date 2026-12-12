import { describe, expect, it } from "vitest";

import type { TrimSoundAction } from "@/lib/timeline/edits/trimSound";
import type { RegionEdge } from "@/lib/timeline/trimRegion";

import findSoundTrimSelection from "@/lib/timeline/findSoundTrimSelection";

const regions = [
  { id: "region-100", start: 100, end: 200 },
  { id: "region-400", start: 400, end: 450 },
  { id: "region-600", start: 600, end: 700 },
];

// The sound between the first two silences, its edge moved to the frame.
const select = (edge: RegionEdge, frame: number) => {
  const action: TrimSoundAction = {
    type: "trimSound",
    start: 200,
    end: 400,
    edge,
    frame,
  };
  return findSoundTrimSelection(regions, action, 1000);
};

describe("findSoundTrimSelection", () => {
  it("keeps the sound selected at its new size", () => {
    expect(select("start", 150)).toEqual({
      kind: "sound",
      start: 150,
      end: 400,
    });
  });

  it("selects the joined sound when it grows over a silence", () => {
    expect(select("end", 500)).toEqual({ kind: "sound", start: 200, end: 600 });
  });

  it("selects the joined silence when the sound shrinks away", () => {
    expect(select("start", 400)).toEqual({ kind: "silence", id: "region-100" });
  });
});
