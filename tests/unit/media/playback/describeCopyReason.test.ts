import { describe, expect, it } from "vitest";

import describeCopyReason from "@/lib/media/playback/describeCopyReason";

const video = {
  frameRate: { numerator: 25, denominator: 1 },
  nominalFrameRate: { numerator: 25, denominator: 1 },
  isVariableFrameRate: false,
  codec: "h264",
  profile: "High",
  codecTag: "avc1",
  level: 41,
  bitDepth: 8,
  width: 1920,
  height: 1080,
};

const mediaWith = (offsetSamples: number, hasVideo = true) => ({
  id: "3f2a7c1e-9b4d-4e8a-a1c2-5d6e7f8a9b0c",
  fileName: "take.mp4",
  info: {
    durationSeconds: 10,
    storesLength: true,
    audio: {
      channels: 2,
      sampleRate: 48_000,
      trackCount: 1,
      trackName: null,
      isDefaultTrack: true,
      offsetSamples,
    },
    video: hasVideo ? video : null,
    startTimecode: null,
    timeReference: null,
  },
});

describe("describeCopyReason", () => {
  it("says when the sound and picture start apart", () => {
    expect(describeCopyReason(mediaWith(24_000)))
      .toBe("This video’s sound and picture start at different times.");
  });

  it("says when a recording stores no length", () => {
    const { id, fileName, info } = mediaWith(0);
    const recording = { id, fileName, info: { ...info, storesLength: false } };
    expect(describeCopyReason(recording))
      .toBe("This video’s length is missing.");
  });

  it("says when another audio track is set to play first", () => {
    const { id, fileName, info } = mediaWith(0);
    const audio = { ...info.audio, isDefaultTrack: false };
    const media = { id, fileName, info: { ...info, audio } };
    expect(describeCopyReason(media))
      .toBe("This video has another audio track set to play first.");
  });

  it("otherwise names the video the browser can't play", () => {
    expect(describeCopyReason(mediaWith(0)))
      .toBe("This browser can’t play H.264 video.");
  });

  it("is null for an audio file", () => {
    expect(describeCopyReason(mediaWith(0, false))).toBeNull();
  });
});
