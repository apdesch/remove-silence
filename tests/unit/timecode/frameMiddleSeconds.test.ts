import { describe, expect, it } from "vitest";

import formatPlaybackTime from "@/lib/format/formatPlaybackTime";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";

const hundredths = { numerator: 100, denominator: 1 };
const ntsc = { numerator: 30000, denominator: 1001 };

describe("frameMiddleSeconds", () => {
  it("aims halfway through the frame", () => {
    expect(frameMiddleSeconds(205, hundredths)).toBe(2.055);
    expect(frameMiddleSeconds(0, ntsc)).toBe(1001 / 60000);
  });

  it("shows exactly the frame it aims at", () => {
    const audioOnly = {
      rate: hundredths,
      isDropFrame: false,
      isAudioClock: false,
      startFrame: 0,
    };
    const seconds = frameMiddleSeconds(205, hundredths);
    expect(formatPlaybackTime(seconds, audioOnly)).toBe("00:00:02:05");
    const dropFrame = {
      rate: ntsc,
      isDropFrame: true,
      startFrame: 0,
      isAudioClock: false,
    };
    const minute = frameMiddleSeconds(1800, ntsc);
    expect(formatPlaybackTime(minute, dropFrame)).toBe("00:01:00;02");
  });
});
