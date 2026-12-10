import { describe, expect, it } from "vitest";

import type { SequenceMode } from "@/lib/timeline/buildSequence";

import buildCutFilter from "@/lib/export/buildCutFilter";

const pal = { numerator: 25, denominator: 1 };
const ripple: SequenceMode = "ripple";
const gaps: SequenceMode = "gaps";

const video = {
  rate: pal,
  isVariableFrameRate: false,
  sampleRate: 48_000,
  audioOffset: 0,
  hasVideo: true,
  mode: ripple,
  fades: false,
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

  it("evens out a variable-rate picture before cutting it", () => {
    const filter = buildCutFilter([{ start: 10, end: 40 }], {
      ...video,
      rate: { numerator: 32400, denominator: 1199 },
      isVariableFrameRate: true,
    });
    const [picture, ...rest] = filter.split(";");
    expect(picture).toBe("[0:v:0]setpts=PTS-STARTPTS,fps=32400/1199,"
      + "segment=frames=10|40[v0][v1][v2]");
    expect(rest.join(";")).not.toContain("fps=");
  });

  it("lines the sound up with the first frame before cutting it", () => {
    const kept = [{ start: 10, end: 40 }];
    const late = buildCutFilter(kept, { ...video, audioOffset: 24_000 });
    expect(late).toContain("[0:a:0]adelay=delays=24000S:all=1,"
      + "asetpts=N/SR/TB,asegment=samples=19200|76800");
    const early = { ...video, audioOffset: -805 };
    expect(buildCutFilter(kept, early))
      .toContain("[0:a:0]atrim=start_sample=805,asetpts=N/SR/TB,asegment");
  });

  it("lines it up with gaps and with fades too", () => {
    const kept = [{ start: 10, end: 40 }, { start: 60, end: 90 }];
    const late = { ...video, audioOffset: 24_000 };
    const lined = "[0:a:0]adelay=delays=24000S:all=1,asetpts=N/SR/TB,";
    const faded = buildCutFilter(kept, { ...late, fades: true });
    expect(faded).toContain(`${lined}asplit=3`);
    const muted = { ...late, mode: gaps };
    expect(buildCutFilter(kept, muted)).toContain(`${lined}asegment`);
    const fadedGaps = { ...muted, fades: true };
    expect(buildCutFilter(kept, fadedGaps)).toContain(`${lined}asegment`);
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
      "[0:v:0]setpts=PTS-STARTPTS[v]",
      "[0:a:0]asegment=samples=19200|76800[a0][a1][a2]",
      "[a0]volume=0,asetpts=PTS-STARTPTS[a0k]",
      "[a1]asetpts=PTS-STARTPTS[a1k]",
      "[a2]volume=0,asetpts=PTS-STARTPTS[a2k]",
      "[a0k][a1k][a2k]concat=n=3:v=0:a=1[a]",
    ]);
  });
  it("with fades blends each join from its own copies of the audio", () => {
    const kept = [{ start: 0, end: 50 }, { start: 60, end: 100 }];
    const filter = buildCutFilter(kept, {
      ...video,
      hasVideo: false,
      fades: true,
    });
    expect(filter.split(";")).toEqual([
      "[0:a:0]asplit=3[body][out][into]",
      "[body]asegment=samples=94080|117120|192000"
        + "[bodyp0][bodyp1][bodyp2][bodyp3]",
      "[bodyp0]asetpts=PTS-STARTPTS[body0]",
      "[bodyp1]anullsink",
      "[bodyp2]asetpts=PTS-STARTPTS[body1]",
      "[bodyp3]anullsink",
      "[out]asegment=samples=94080|97920[outp0][outp1][outp2]",
      "[outp0]anullsink",
      "[outp1]asetpts=PTS-STARTPTS[out0]",
      "[outp2]anullsink",
      "[into]asegment=samples=113280|117120[intop0][intop1][intop2]",
      "[intop0]anullsink",
      "[intop1]asetpts=PTS-STARTPTS[into0]",
      "[intop2]anullsink",
      "[out0]afade=t=out:ns=3840[fo0]",
      "[into0]afade=t=in:ns=3840[fi0]",
      "[fo0][fi0]amix=inputs=2:duration=longest:normalize=0,"
        + "asetpts=N/SR/TB[m0]",
      "[body0][m0][body1]concat=n=3:v=0:a=1[a]",
    ]);
  });

  it("with fades and nothing to blend, writes the hard cut", () => {
    const kept = [{ start: 10, end: 40 }];
    expect(buildCutFilter(kept, { ...video, fades: true }))
      .toBe(buildCutFilter(kept, video));
  });

  it("with gaps and fades fades the removed audio out and in", () => {
    const filter = buildCutFilter([{ start: 10, end: 40 }], {
      ...video,
      mode: gaps,
      fades: true,
    });
    expect(filter.split(";")).toEqual([
      "[0:v:0]setpts=PTS-STARTPTS[v]",
      "[0:a:0]asegment=samples=17280|19200|76800|78720[a0][a1][a2][a3][a4]",
      "[a0]volume=0,asetpts=PTS-STARTPTS[a0k]",
      "[a1]asetpts=PTS-STARTPTS,afade=t=in:ns=1920[a1k]",
      "[a2]asetpts=PTS-STARTPTS[a2k]",
      "[a3]asetpts=PTS-STARTPTS,afade=t=out:ns=1920[a3k]",
      "[a4]volume=0,asetpts=PTS-STARTPTS[a4k]",
      "[a0k][a1k][a2k][a3k][a4k]concat=n=5:v=0:a=1[a]",
    ]);
  });
});
