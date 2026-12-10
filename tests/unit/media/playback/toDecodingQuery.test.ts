import { describe, expect, it } from "vitest";

import type { UploadedVideo } from "@/lib/media/uploadMedia";

import toDecodingQuery from "@/lib/media/playback/toDecodingQuery";

const video: UploadedVideo = {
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

describe("toDecodingQuery", () => {
  it("names H.264 by profile and level", () => {
    const query = toDecodingQuery(video);
    expect(query).toBe('video/mp4; codecs="avc1.640029"');
  });

  it("tells High 4:4:4 apart, which few browsers play", () => {
    const query = toDecodingQuery({
      ...video,
      profile: "High 4:4:4 Predictive",
      level: 30,
    });
    expect(query).toBe('video/mp4; codecs="avc1.f4001e"');
  });

  it("asks about ProRes by its fourcc", () => {
    const prores = { ...video, codec: "prores", codecTag: "apch" };
    const query = toDecodingQuery(prores);
    expect(query).toBe('video/quicktime; codecs="apch"');
  });

  it("marks HEVC 10-bit as Main 10", () => {
    const hevc = {
      ...video,
      codec: "hevc",
      bitDepth: 10,
      level: 123,
    };
    const query = toDecodingQuery(hevc);
    expect(query).toBe('video/mp4; codecs="hvc1.2.4.L123.B0"');
  });

  it("asks about VP8, which has no profiles", () => {
    const vp8 = { ...video, codec: "vp8", profile: "0" };
    expect(toDecodingQuery(vp8)).toBe('video/webm; codecs="vp8"');
  });

  it("gives no query for codecs no browser plays", () => {
    const dnxhd = { ...video, codec: "dnxhd" };
    expect(toDecodingQuery(dnxhd)).toBeNull();
    const unknownProfile = { ...video, profile: "Extended" };
    expect(toDecodingQuery(unknownProfile)).toBeNull();
  });
});
