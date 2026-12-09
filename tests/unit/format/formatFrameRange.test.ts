import { describe, expect, it } from "vitest";

import formatFrameRange from "@/lib/format/formatFrameRange";
import formatTimelineFrame from "@/lib/format/formatTimelineFrame";

const audioOnly = {
  rate: { numerator: 100, denominator: 1 },
  isDropFrame: false,
  isAudioClock: false,
  startFrame: 0,
};

const dropFrame = {
  rate: { numerator: 30000, denominator: 1001 },
  isDropFrame: true,
  isAudioClock: false,
  startFrame: 0,
};

describe("formatTimelineFrame", () => {
  it("offsets by the start timecode and uses drop-frame", () => {
    const startsAtHour = { ...audioOnly, startFrame: 360000 };
    expect(formatTimelineFrame(205, startsAtHour)).toBe("01:00:02:05");
    expect(formatTimelineFrame(1800, dropFrame)).toBe("00:01:00;02");
  });
});

describe("formatFrameRange", () => {
  it("joins the two ends", () => {
    const range = { start: 205, end: 347 };
    expect(formatFrameRange(range, audioOnly)).toBe(
      "00:00:02:05 – 00:00:03:47",
    );
  });
});
