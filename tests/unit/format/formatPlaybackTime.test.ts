import { describe, expect, it } from "vitest";

import formatPlaybackTime from "@/lib/format/formatPlaybackTime";

const pal = {
  rate: { numerator: 25, denominator: 1 },
  isDropFrame: false,
  isAudioClock: false,
  startFrame: 0,
};

describe("formatPlaybackTime", () => {
  it("shows the frame on screen, rounding down", () => {
    expect(formatPlaybackTime(0.04, pal)).toBe("00:00:00:01");
    expect(formatPlaybackTime(0.079, pal)).toBe("00:00:00:01");
  });

  it("adds the file's start timecode", () => {
    const timebase = { ...pal, startFrame: 90000 };
    expect(formatPlaybackTime(1, timebase)).toBe("01:00:01:00");
  });

  it("uses drop-frame labels at 29.97", () => {
    const timebase = {
      rate: { numerator: 30000, denominator: 1001 },
      isDropFrame: true,
      isAudioClock: false,
      startFrame: 0,
    };
    expect(formatPlaybackTime(60.06, timebase)).toBe("00:01:00;02");
  });

  it("shows a placeholder for times it can't use", () => {
    expect(formatPlaybackTime(Number.NaN, pal)).toBe("--:--:--:--");
    expect(formatPlaybackTime(-1, pal)).toBe("--:--:--:--");
  });
});
