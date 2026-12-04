import { describe, expect, it } from "vitest";

import type { SequenceMode } from "@/lib/timeline/buildSequence";

import buildCutFilter from "@/lib/export/buildCutFilter";

const pal = { numerator: 25, denominator: 1 };
const ripple: SequenceMode = "ripple";
const gaps: SequenceMode = "gaps";
const video = {
  rate: pal,
  sampleRate: 48_000,
  hasVideo: true,
  mode: ripple,
};

describe("buildCutFilter", () => {
  it("cuts video at frames and audio at each frame's first sample", () => {
    const filter = buildCutFilter([{ start: 10, end: 40 }], video);
    expect(filter.split(";")).toEqual([
      "[0:v:0]segment=frames=10|40[v0][v1][v2]",
      "[v0]nullsink",
      "[v2]nullsink",
      "[v1]setpts=PTS-STARTPTS[v1k]",
      "[v1k]concat=n=1:v=1:a=0[v]",
      "[0:a:0]asegment=samples=19200|76800[a0][a1][a2]",
      "[a0]anullsink",
      "[a2]anullsink",
      "[a1]asetpts=PTS-STARTPTS[a1k]",
      "[a1k]concat=n=1:v=0:a=1[a]",
    ]);
  });

  it("keeps the first piece when the edit starts at frame 0", () => {
    const kept = [{ start: 0, end: 5 }, { start: 9, end: 12 }];
    const filter = buildCutFilter(kept, { ...video, hasVideo: false });
    expect(filter.split(";")).toEqual([
      "[0:a:0]asegment=samples=9600|17280|23040[a0][a1][a2][a3]",
      "[a1]anullsink",
      "[a3]anullsink",
      "[a0]asetpts=PTS-STARTPTS[a0k]",
      "[a2]asetpts=PTS-STARTPTS[a2k]",
      "[a0k][a2k]concat=n=2:v=0:a=1[a]",
    ]);
  });

  it("with gaps keeps the picture and mutes the removed audio", () => {
    const filter = buildCutFilter([{ start: 10, end: 40 }], {
      ...video,
      mode: gaps,
    });
    expect(filter.split(";")).toEqual([
      "[0:v:0]null[v]",
      "[0:a:0]asegment=samples=19200|76800[a0][a1][a2]",
      "[a0]volume=0,asetpts=PTS-STARTPTS[a0k]",
      "[a1]asetpts=PTS-STARTPTS[a1k]",
      "[a2]volume=0,asetpts=PTS-STARTPTS[a2k]",
      "[a0k][a1k][a2k]concat=n=3:v=0:a=1[a]",
    ]);
  });
});
