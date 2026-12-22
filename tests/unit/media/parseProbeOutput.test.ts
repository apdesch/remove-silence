import { describe, expect, it } from "vitest";

import type { TrackTiming } from "@/lib/media/probe/readAudioOffset";

import parseProbeOutput from "@/lib/media/parseProbeOutput";

const audioStream = {
  codec_type: "audio",
  codec_name: "aac",
  sample_rate: "48000",
  channels: 2,
};

const videoStream = {
  codec_type: "video",
  codec_name: "h264",
  width: 1920,
  height: 1080,
  r_frame_rate: "24000/1001",
  avg_frame_rate: "24000/1001",
};

const format = {
  duration: "768.000000",
  format_name: "mov,mp4,m4a,3gp,3g2,mj2",
};

const noTiming: TrackTiming = {
  frameCount: null,
  frameTimes: [],
  videoStart: null,
  audioStart: null,
  endSeconds: null,
};

const probe = (
  streams: readonly object[],
  formatOverrides = {},
  timing = noTiming,
) => {
  const output = JSON.stringify({
    streams,
    format: { ...format, ...formatOverrides },
  });
  return parseProbeOutput(output, timing);
};

const infoOf = (
  streams: readonly object[],
  formatOverrides = {},
  timing = noTiming,
) => {
  const result = probe(streams, formatOverrides, timing);
  if (!result.ok) throw new Error(`probe failed: ${result.error}`);
  return result.info;
};

describe("parseProbeOutput", () => {
  it("reads a typical video file", () => {
    expect(infoOf([videoStream, audioStream])).toEqual({
      durationSeconds: 768,
      storesLength: true,
      formatName: "mov,mp4,m4a,3gp,3g2,mj2",
      audio: {
        codec: "aac",
        sampleRate: 48_000,
        channels: 2,
        trackCount: 1,
        trackName: null,
        isDefaultTrack: true,
        offsetSamples: 0,
        hasInvalidSamples: false,
      },
      video: {
        codec: "h264",
        profile: null,
        codecTag: null,
        level: null,
        bitDepth: 8,
        width: 1920,
        height: 1080,
        frameRate: { numerator: 24000, denominator: 1001 },
        nominalFrameRate: { numerator: 24000, denominator: 1001 },
        isVariableFrameRate: false,
      },
      startTimecode: null,
      timeReference: null,
    });
  });

  it("reads a Broadcast Wave file's time reference", () => {
    const tags = { time_reference: "172800000" };
    const info = infoOf([audioStream], { tags });
    expect(info.timeReference).toBe(172_800_000);
  });

  it("treats cover art as audio only", () => {
    const coverArt = {
      ...videoStream,
      codec_name: "mjpeg",
      disposition: { attached_pic: 1 },
    };
    expect(infoOf([audioStream, coverArt]).video).toBeNull();
  });

  it("flags variable frame rate and uses the average rate", () => {
    const phoneVideo = {
      ...videoStream,
      r_frame_rate: "120/1",
      avg_frame_rate: "30000/1001",
    };
    const { video } = infoOf([phoneVideo, audioStream]);
    expect(video?.isVariableFrameRate).toBe(true);
    expect(video?.frameRate).toEqual({ numerator: 30000, denominator: 1001 });
    expect(video?.nominalFrameRate).toEqual({ numerator: 120, denominator: 1 });
  });

  it("takes a varying video's length from its frames' own times", () => {
    const frameTimes = [0, 0.04, 0.08, 0.16, 0.2];
    const timing = { ...noTiming, frameCount: 5, frameTimes };
    const pal = { ...videoStream, r_frame_rate: "25/1", avg_frame_rate: "" };
    const still = frameTimes.map((time) => time * 10);
    const slow = { ...timing, frameTimes: still };
    expect(infoOf([pal, audioStream], {}, timing).durationSeconds)
      .toBeCloseTo(0.25, 9);
    expect(infoOf([pal, audioStream], {}, slow).durationSeconds)
      .toBeCloseTo(2.5, 9);
  });

  it("falls back to the stream rate when the average is unknown", () => {
    const unknownAverage = { ...videoStream, avg_frame_rate: "0/0" };
    const { video } = infoOf([unknownAverage, audioStream]);
    expect(video?.frameRate.numerator).toBe(24000);
    expect(video?.isVariableFrameRate).toBe(false);
  });

  it("reads start timecode from a timecode track", () => {
    const timecodeTrack = {
      codec_type: "data",
      tags: { timecode: "01:00:00;00" },
    };
    const { startTimecode } = infoOf([videoStream, audioStream, timecodeTrack]);
    expect(startTimecode).toEqual({ text: "01:00:00;00", dropFrame: true });
  });

  it("reads start timecode from the container and normalizes dots", () => {
    const tags = { tags: { timecode: "10:00:00.12" } };
    expect(infoOf([audioStream], tags).startTimecode).toEqual({
      text: "10:00:00;12",
      dropFrame: true,
    });
  });

  it("ignores malformed timecode tags", () => {
    const tags = { tags: { timecode: "not a timecode" } };
    expect(infoOf([audioStream], tags).startTimecode).toBeNull();
  });

  it("counts every audio stream", () => {
    const streams = [videoStream, audioStream, audioStream];
    expect(infoOf(streams).audio.trackCount).toBe(2);
  });

  it("sees when players pick another audio track first", () => {
    const marked = (isDefault: number) => {
      return { ...audioStream, disposition: { default: isDefault } };
    };
    const isFirstPlayed = (streams: readonly object[]) => {
      return infoOf([videoStream, ...streams]).audio.isDefaultTrack;
    };
    expect(isFirstPlayed([marked(0), marked(1)])).toBe(false);
    expect(isFirstPlayed([marked(1), marked(1)])).toBe(true);
    expect(isFirstPlayed([marked(0), marked(0)])).toBe(true);
    expect(isFirstPlayed([audioStream, audioStream])).toBe(true);
  });

  it("names the first audio track from its title, then its handler", () => {
    const nameOf = (tags: object) => {
      return infoOf([{ ...audioStream, tags }, audioStream]).audio.trackName;
    };
    expect(nameOf({ handler_name: " Camera mic " })).toBe("Camera mic");
    expect(nameOf({ title: "Lav", handler_name: "Mic" })).toBe("Lav");
    expect(nameOf({ title: " ", handler_name: "SoundHandler" })).toBeNull();
    expect(nameOf({ handler_name: "Core Media Audio" })).toBeNull();
    expect(nameOf({})).toBeNull();
  });

  it("rejects files without audio", () => {
    expect(probe([videoStream])).toEqual({ ok: false, error: "no-audio" });
  });

  it("finds a missing length from the last packet", () => {
    const timing = { ...noTiming, endSeconds: 12.5 };
    const info = infoOf([audioStream], { duration: undefined }, timing);
    expect(info.durationSeconds).toBe(12.5);
    expect(info.storesLength).toBe(false);
  });

  it("rejects missing or broken durations", () => {
    const expected = { ok: false, error: "invalid-duration" };
    expect(probe([audioStream], { duration: "N/A" })).toEqual(expected);
    expect(probe([audioStream], { duration: "0" })).toEqual(expected);
  });

  it("rejects output that is not ffprobe JSON", () => {
    const expected = { ok: false, error: "unreadable" };
    expect(parseProbeOutput("not json", noTiming)).toEqual(expected);
    expect(parseProbeOutput('{"streams": "nope"}', noTiming)).toEqual(expected);
  });

  describe("video length comes from the video track's frames", () => {
    const paddedAudio = { duration: "10.900000" };
    const pal = {
      ...videoStream,
      r_frame_rate: "25/1",
      avg_frame_rate: "25/1",
    };
    const lengthOf = (stream: object) => {
      return infoOf([stream, audioStream], paddedAudio).durationSeconds;
    };

    it("uses the packets counted while probing", () => {
      const counted = { ...pal, nb_frames: "999" };
      const timing = { ...noTiming, frameCount: 272 };
      const info = infoOf([counted, audioStream], paddedAudio, timing);
      expect(info.durationSeconds).toBe(10.88);
    });

    it("falls back to the stored frame count", () => {
      const stored = { ...pal, nb_frames: "272" };
      expect(lengthOf(stored)).toBe(10.88);
    });

    it("falls back to the track's own length, snapped to frames", () => {
      const timed = { ...pal, duration: "10.879" };
      expect(lengthOf(timed)).toBe(10.88);
    });

    it("counts 29.97 frames without rounding drift", () => {
      const ntsc = {
        ...videoStream,
        r_frame_rate: "30000/1001",
        avg_frame_rate: "30000/1001",
      };
      const timing = { ...noTiming, frameCount: 326 };
      const info = infoOf([ntsc, audioStream], paddedAudio, timing);
      expect(info.durationSeconds * 30000 / 1001).toBeCloseTo(326, 9);
    });
  });

  it("reads the codec details the browser check needs", () => {
    const prores = {
      ...videoStream,
      codec_name: "prores",
      codec_tag_string: "apch",
      profile: "HQ",
      level: -99,
      pix_fmt: "yuv422p10le",
    };
    expect(infoOf([prores, audioStream]).video).toMatchObject({
      codec: "prores",
      profile: "HQ",
      codecTag: "apch",
      level: null,
      bitDepth: 10,
    });
    const h264 = {
      ...videoStream,
      profile: "High",
      level: 41,
      pix_fmt: "yuv420p",
    };
    expect(infoOf([h264, audioStream]).video).toMatchObject({
      level: 41,
      bitDepth: 8,
      codecTag: null,
    });
  });
});
