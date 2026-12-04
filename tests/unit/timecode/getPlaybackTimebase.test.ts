import { describe, expect, it } from "vitest";

import getPlaybackTimebase from "@/lib/timecode/getPlaybackTimebase";

const ntsc = { numerator: 30000, denominator: 1001 };
const pal = { numerator: 25, denominator: 1 };

describe("getPlaybackTimebase", () => {
  it("uses the video's frame rate", () => {
    const source = { video: { frameRate: pal }, startTimecode: null };
    expect(getPlaybackTimebase(source)).toEqual({
      rate: pal,
      isDropFrame: false,
      startFrame: 0,
      isAudioClock: false,
    });
  });

  it("counts hundredths of a second for audio-only files", () => {
    const timebase = getPlaybackTimebase({ video: null, startTimecode: null });
    expect(timebase.rate).toEqual({ numerator: 100, denominator: 1 });
    expect(timebase.isAudioClock).toBe(true);
  });

  it("starts at the file's drop-frame timecode", () => {
    const timebase = getPlaybackTimebase({
      video: { frameRate: ntsc },
      startTimecode: { text: "01:00:00;00", dropFrame: true },
    });
    expect(timebase.isDropFrame).toBe(true);
    expect(timebase.startFrame).toBe(107892);
  });

  it("ignores a start timecode it can't read", () => {
    const timebase = getPlaybackTimebase({
      video: { frameRate: pal },
      startTimecode: { text: "99:99:99:99", dropFrame: false },
    });
    expect(timebase.startFrame).toBe(0);
  });
});
