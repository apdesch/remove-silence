import { describe, expect, it } from "vitest";

import needsCopy from "@/lib/media/playback/needsCopy";

const video = {
  frameRate: { numerator: 25, denominator: 1 },
  nominalFrameRate: { numerator: 25, denominator: 1 },
  isVariableFrameRate: false,
  codec: "vp9",
  profile: null,
  codecTag: null,
  level: null,
  bitDepth: 8,
  width: 1920,
  height: 1080,
};

const mediaWith = (storesLength: boolean, offsetSamples = 0) => ({
  id: "3f2a7c1e-9b4d-4e8a-a1c2-5d6e7f8a9b0c",
  fileName: "recording.webm",
  info: {
    durationSeconds: 10,
    storesLength,
    audio: {
      channels: 2,
      sampleRate: 48_000,
      trackCount: 1,
      trackName: null,
      isDefaultTrack: true,
      offsetSamples,
    },
    video,
    startTimecode: null,
    timeReference: null,
  },
});

describe("needsCopy", () => {
  it("is true for a recording that stores no length", () => {
    expect(needsCopy(mediaWith(false))).toBe(true);
  });

  it("is true when the sound and picture start apart", () => {
    expect(needsCopy(mediaWith(true, 24_000))).toBe(true);
  });

  it("is true when another audio track is set to play first", () => {
    const { id, fileName, info } = mediaWith(true);
    const audio = { ...info.audio, isDefaultTrack: false };
    expect(needsCopy({ id, fileName, info: { ...info, audio } })).toBe(true);
  });

  it("is false for an ordinary video", () => {
    expect(needsCopy(mediaWith(true))).toBe(false);
  });

  it("is false for audio, which plays from its decoded sound", () => {
    const { id, fileName, info } = mediaWith(false);
    const audio = { id, fileName, info: { ...info, video: null } };
    expect(needsCopy(audio)).toBe(false);
  });
});
