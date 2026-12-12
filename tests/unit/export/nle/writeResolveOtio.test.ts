import { describe, expect, it } from "vitest";

import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";

import writeResolveOtio from "@/lib/export/nle/writeResolveOtio";

const timeline: NleTimeline = {
  name: "interview",
  fileName: "interview.mov",
  rate: { numerator: 30000, denominator: 1001 },
  isDropFrame: true,
  startFrame: 107_892,
  sourceFrames: 300,
  recordFrames: 50,
  clips: [{ sourceIn: 10, sourceOut: 60, recordIn: 0 }],
  crossfades: [],
  video: { width: 1920, height: 1080 },
  channels: 2,
  sampleRate: 48_000,
};

const parse = (text: string) => JSON.parse(text);

const readStart = (changes: Partial<NleTimeline>) => {
  const otio = parse(writeResolveOtio({ ...timeline, ...changes }));
  return otio.global_start_time.value;
};

describe("writeResolveOtio", () => {
  it("starts a drop-frame timeline where Resolve reads its timecode", () => {
    // 01:00:00;00, read as non-drop.
    expect(readStart({})).toBe(108_000);
    const at5994 = { numerator: 60000, denominator: 1001 };
    expect(readStart({ rate: at5994, startFrame: 215_784 })).toBe(216_000);
  });

  it("leaves each clip's own frames alone", () => {
    const [video] = parse(writeResolveOtio(timeline)).tracks.children;
    const [clip] = video.children;
    expect(clip.source_range.start_time.value).toBe(107_902);
    expect(clip.source_range.duration.value).toBe(50);
  });

  it("starts any other timeline at its own frame", () => {
    expect(readStart({ isDropFrame: false })).toBe(107_892);
    const rate = { numerator: 25, denominator: 1 };
    expect(readStart({ isDropFrame: false, rate, startFrame: 90_000 }))
      .toBe(90_000);
    expect(readStart({ startFrame: 0 })).toBe(0);
  });
});
