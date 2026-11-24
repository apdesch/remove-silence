import { describe, expect, it } from "vitest";
import buildSequence, {
  type SequenceMode,
} from "@/lib/timeline/buildSequence";
import findPlaybackJump from "@/lib/timeline/findPlaybackJump";
import findPlayedRanges from "@/lib/timeline/findPlayedRanges";
import findPlayStart from "@/lib/timeline/findPlayStart";
import sequenceToSource from "@/lib/timeline/sequenceToSource";
import sourceToSequence from "@/lib/timeline/sourceToSequence";
import type {
  Region,
  TimelineDocument,
} from "@/lib/timeline/createTimelineDocument";
import timelineReducer, {
  type TimelineAction,
} from "@/lib/timeline/timelineReducer";
import trimCut from "@/lib/timeline/trimCut";
import type { RegionEdge } from "@/lib/timeline/trimRegion";

// A 1000-frame file with silences at 200–350 and 600–700 removed.
const cuts = [
  { start: 0, end: 200 },
  { start: 350, end: 600 },
  { start: 700, end: 1000 },
];
const ripple = buildSequence(cuts, 1000, "ripple");
const gaps = buildSequence(cuts, 1000, "gaps");

describe("buildSequence", () => {
  it("is the whole file before a cut", () => {
    const uncut = buildSequence(null, 1000, "ripple");
    expect(uncut.clips).toEqual([
      { sourceStart: 0, sourceEnd: 1000, sequenceStart: 0 },
    ]);
    expect(uncut.isCut).toBe(false);
  });

  it("places clips back to back with ripple", () => {
    expect(ripple.clips.map((clip) => clip.sequenceStart)).toEqual([
      0, 200, 450,
    ]);
    expect(ripple.totalFrames).toBe(750);
  });

  it("keeps clip times with gaps", () => {
    expect(gaps.clips.map((clip) => clip.sequenceStart)).toEqual([
      0, 350, 700,
    ]);
    expect(gaps.totalFrames).toBe(1000);
  });
});

describe("sequence and file frames", () => {
  it("map exactly at every clip boundary with ripple", () => {
    expect(sequenceToSource(ripple, 199)).toBe(199);
    expect(sequenceToSource(ripple, 200)).toBe(350);
    expect(sequenceToSource(ripple, 449)).toBe(599);
    expect(sequenceToSource(ripple, 450)).toBe(700);
    expect(sequenceToSource(ripple, 750)).toBe(1000);
    expect(sourceToSequence(ripple, 350)).toBe(200);
    expect(sourceToSequence(ripple, 999)).toBe(749);
  });

  it("maps removed material to where playback resumes", () => {
    expect(sourceToSequence(ripple, 250)).toBe(200);
    expect(sourceToSequence(gaps, 250)).toBe(250);
  });

  it("is the identity with gaps", () => {
    for (const frame of [0, 199, 200, 349, 350, 650, 999]) {
      expect(sequenceToSource(gaps, frame)).toBe(frame);
      expect(sourceToSequence(gaps, frame)).toBe(frame);
    }
  });
});

const trimAt = (index: number, edge: RegionEdge, frame: number) => {
  return trimCut(cuts, { index, edge, frame }, 1000);
};

describe("trimCut", () => {
  it("extends into the removed silence but not into the next clip", () => {
    expect(trimAt(0, "end", 260)[0]).toEqual({
      start: 0,
      end: 260,
    });
    expect(trimAt(0, "end", 500)[0]).toEqual({
      start: 0,
      end: 350,
    });
  });

  it("keeps at least one frame and stays inside the file", () => {
    expect(trimAt(1, "start", 650)[1]).toEqual({
      start: 599,
      end: 600,
    });
    expect(trimAt(2, "end", 1200)).toBe(cuts);
  });
});

describe("findPlaybackJump", () => {
  it("plays inside a range, jumps between them and ends after", () => {
    expect(findPlaybackJump(cuts, 150)).toBeNull();
    expect(findPlaybackJump(cuts, 200)).toBe(350);
    expect(findPlaybackJump(cuts, 999)).toBeNull();
    expect(findPlaybackJump(cuts, 1000)).toBe("end");
  });
});

describe("cut actions", () => {
  const document: TimelineDocument = { totalFrames: 1000, regions: [], cuts };

  it("trims a clip and is a no-op when nothing changes", () => {
    const trim: TimelineAction = {
      type: "trimCut",
      index: 0,
      edge: "end",
      frame: 260,
    };
    expect(timelineReducer(document, trim).cuts?.[0]?.end).toBe(260);
    const same: TimelineAction = { ...trim, frame: 200 };
    expect(timelineReducer(document, same)).toBe(document);
  });

  it("removes a clip, and ignores either action before a cut", () => {
    const remove: TimelineAction = { type: "removeCut", index: 1 };
    expect(timelineReducer(document, remove).cuts).toEqual([
      { start: 0, end: 200 },
      { start: 700, end: 1000 },
    ]);
    const uncut: TimelineDocument = { ...document, cuts: null };
    expect(timelineReducer(uncut, remove)).toBe(uncut);
  });
});

describe("findPlayStart", () => {
  it("starts here inside a clip, or at the next one after a gap", () => {
    expect(findPlayStart(cuts, 150)).toBeNull();
    expect(findPlayStart(cuts, 250)).toBe(350);
  });

  it("starts again from the first clip at or past the end", () => {
    expect(findPlayStart(cuts, 1000)).toBe(0);
    expect(findPlayStart([{ start: 50, end: 90 }], 95)).toBe(50);
    expect(findPlayStart([], 10)).toBeNull();
  });
});

describe("findPlayedRanges", () => {
  const region = (start: number, end: number, isKept = false): Region => ({
    id: `region-${start}`,
    start,
    end,
    state: isKept ? "keep" : "remove",
  });
  const ripple: SequenceMode = "ripple";
  const base = {
    cuts: null,
    sequenceMode: ripple,
    isSkipping: false,
    regions: [region(200, 350), region(600, 700, true)],
    totalFrames: 1000,
  };

  it("plays everything unless skipping or cut", () => {
    expect(findPlayedRanges(base)).toBeNull();
  });

  it("skips only silences marked for removal", () => {
    expect(findPlayedRanges({ ...base, isSkipping: true })).toEqual({
      ranges: [
        { start: 0, end: 200 },
        { start: 350, end: 1000 },
      ],
      mode: "jump",
    });
  });

  it("plays everything when skipping would leave nothing", () => {
    const allSilent = { ...base, isSkipping: true, regions: [region(0, 1000)] };
    expect(findPlayedRanges(allSilent)).toBeNull();
  });

  it("plays the clips after a cut, muting gaps", () => {
    const gaps: SequenceMode = "gaps";
    const cut = { ...base, cuts, sequenceMode: gaps };
    expect(findPlayedRanges(cut)).toEqual({ ranges: cuts, mode: "mute" });
  });
});

describe("removing clips after a cut", () => {
  it("keeps the last clip", () => {
    const document: TimelineDocument = {
      totalFrames: 1000,
      regions: [],
      cuts: [{ start: 0, end: 200 }],
    };
    const remove: TimelineAction = { type: "removeCut", index: 0 };
    expect(timelineReducer(document, remove)).toBe(document);
  });
});
