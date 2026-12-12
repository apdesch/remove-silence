import { describe, expect, it } from "vitest";

import type { TimelineDocument } from "@/lib/timeline/createTimelineDocument";
import type { TrimSoundAction } from "@/lib/timeline/edits/trimSound";

import trimSound from "@/lib/timeline/edits/trimSound";

const document: TimelineDocument = {
  totalFrames: 1000,
  regions: [
    { id: "region-100", start: 100, end: 200 },
    { id: "region-400", start: 400, end: 450 },
    { id: "region-600", start: 600, end: 700 },
  ],
  added: [],
};

type Change = Omit<TrimSoundAction, "type">;

const trim = (change: Change, from = document) => {
  return trimSound(from, { type: "trimSound", ...change });
};

const middle = { start: 200, end: 400 };

describe("trimSound", () => {
  it("joins two sounds when the silence between them shrinks away", () => {
    const { regions } = trim({ ...middle, edge: "end", frame: 500 });
    expect(regions.map((region) => region.id)).toEqual([
      "region-100",
      "region-600",
    ]);
  });

  it("joins two silences when the sound between them shrinks away", () => {
    const { regions } = trim({ ...middle, edge: "start", frame: 400 });
    expect(regions[0]).toEqual({ id: "region-100", start: 100, end: 450 });
    expect(regions).toHaveLength(2);
  });

  it("adds a silence it creates at the file's edge", () => {
    const sound = { start: 0, end: 100 };
    const trimmed = trim({ ...sound, edge: "start", frame: 30 });
    expect(trimmed.added).toEqual([{ start: 0, end: 30 }]);
  });

  it("takes what a sound grows over out of the added silences", () => {
    const marked = { ...document, added: [{ start: 400, end: 450 }] };
    const trimmed = trim({ ...middle, edge: "end", frame: 420 }, marked);
    expect(trimmed.added).toEqual([{ start: 420, end: 450 }]);
  });

  it("leaves the added silences alone when a sound narrows", () => {
    const marked = { ...document, added: [{ start: 50, end: 250 }] };
    const trimmed = trim({ ...middle, edge: "start", frame: 300 }, marked);
    expect(trimmed.added).toEqual([{ start: 50, end: 250 }]);
  });

  it("returns the same document when nothing moves", () => {
    expect(trim({ ...middle, edge: "start", frame: 200 })).toBe(document);
  });
});
