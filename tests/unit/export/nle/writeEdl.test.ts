import { describe, expect, it } from "vitest";

import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";

import writeEdl from "@/lib/export/nle/writeEdl";

const timeline: NleTimeline = {
  name: "interview",
  fileName: "interview.mov",
  rate: { numerator: 25, denominator: 1 },
  isDropFrame: false,
  startFrame: 90_000,
  sourceFrames: 250,
  recordFrames: 125,
  clips: [
    { sourceIn: 0, sourceOut: 50, recordIn: 0 },
    { sourceIn: 100, sourceOut: 175, recordIn: 50 },
  ],
  crossfades: [],
  video: { width: 1920, height: 1080 },
  channels: 2,
  sampleRate: 48_000,
};

describe("writeEdl", () => {
  it("writes one cut event per clip from the start timecode", () => {
    expect(writeEdl(timeline)).toBe([
      "TITLE: interview-cut",
      "FCM: NON-DROP FRAME",
      "",
      "001  INTERVIE AA/V  C        "
        + "01:00:00:00 01:00:02:00 01:00:00:00 01:00:02:00",
      "* FROM CLIP NAME: interview.mov",
      "* SOURCE FILE: interview.mov",
      "002  INTERVIE AA/V  C        "
        + "01:00:04:00 01:00:07:00 01:00:02:00 01:00:05:00",
      "* FROM CLIP NAME: interview.mov",
      "* SOURCE FILE: interview.mov",
      "",
    ].join("\n"));
  });

  it("marks drop-frame and uses its timecode", () => {
    const ntsc = {
      ...timeline,
      rate: { numerator: 30000, denominator: 1001 },
      isDropFrame: true,
      startFrame: 0,
      clips: [{ sourceIn: 1800, sourceOut: 1830, recordIn: 0 }],
    };
    const edl = writeEdl(ntsc);
    expect(edl).toContain("FCM: DROP FRAME");
    // Frame 1,800 is 00:01:00;02: drop-frame skips ;00 and ;01.
    expect(edl).toContain("00:01:00;02 00:01:01;02 00:00:00;00 00:00:01;00");
  });

  it("names audio tracks for audio-only files and keeps reels legal", () => {
    const audio = {
      ...timeline,
      fileName: "take 1 (final).wav",
      video: null,
      channels: 1,
    };
    expect(writeEdl(audio)).toContain("001  TAKE_1__ A     C");
  });
});
