import { describe, expect, it } from "vitest";

import type { UploadedMedia } from "@/lib/media/uploadMedia";

import editorFrameRates from "@/lib/export/nle/editorFrameRates";
import toNleTimeline from "@/lib/export/nle/toNleTimeline";
import buildSequence from "@/lib/timeline/buildSequence";

const media: UploadedMedia = {
  id: "media",
  fileName: "interview.mov",
  info: {
    durationSeconds: 10,
    storesLength: true,
    audio: {
      channels: 2,
      sampleRate: 48_000,
      trackCount: 1,
      trackName: null,
      isDefaultTrack: true,
      offsetSamples: 0,
    },
    video: {
      frameRate: { numerator: 25, denominator: 1 },
      nominalFrameRate: { numerator: 25, denominator: 1 },
      isVariableFrameRate: false,
      codec: "prores",
      profile: "HQ",
      codecTag: "apch",
      level: null,
      bitDepth: 10,
      width: 1920,
      height: 1080,
    },
    startTimecode: { text: "01:00:00:00", dropFrame: false },
    timeReference: null,
  },
};

// 27.01 fps on average, in a file that says 30.
const variedVideo = media.info.video && {
  ...media.info.video,
  frameRate: { numerator: 48600, denominator: 1799 },
  nominalFrameRate: { numerator: 30, denominator: 1 },
  isVariableFrameRate: true,
};

const varied = { ...media, info: { ...media.info, video: variedVideo } };

const kept = [{ start: 0, end: 50 }, { start: 100, end: 175 }];
const options = { sourceFrames: 250, editorRate: editorFrameRates.fallback };

describe("toNleTimeline", () => {
  it("places ripple clips back to back from the file's start", () => {
    const sequence = buildSequence(kept, 250, "ripple");
    const timeline = toNleTimeline(media, sequence, options);
    expect(timeline).toMatchObject({
      name: "interview",
      startFrame: 90_000,
      recordFrames: 125,
      video: { width: 1920, height: 1080 },
      channels: 2,
      sampleRate: 48_000,
    });
    expect(timeline.clips).toEqual([
      { sourceIn: 0, sourceOut: 50, recordIn: 0 },
      { sourceIn: 100, sourceOut: 175, recordIn: 50 },
    ]);
  });

  it("keeps each clip at its own place with gaps", () => {
    const sequence = buildSequence(kept, 250, "gaps");
    const timeline = toNleTimeline(media, sequence, options);
    expect(timeline.recordFrames).toBe(250);
    expect(timeline.clips.map((clip) => clip.recordIn)).toEqual([0, 100]);
  });

  it("writes a near-NTSC rate as 30000/1001 and keeps every frame", () => {
    const frameRate = { numerator: 2997, denominator: 100 };
    const video = media.info.video && { ...media.info.video, frameRate };
    const info = { ...media.info, video, startTimecode: null };
    const sequence = buildSequence(kept, 250, "ripple");
    const timeline = toNleTimeline({ ...media, info }, sequence, options);
    expect(timeline.rate).toEqual({ numerator: 30000, denominator: 1001 });
    expect(timeline).toMatchObject({ sourceFrames: 250, recordFrames: 125 });
    expect(timeline.clips).toEqual([
      { sourceIn: 0, sourceOut: 50, recordIn: 0 },
      { sourceIn: 100, sourceOut: 175, recordIn: 50 },
    ]);
  });

  it("counts a varying rate's edit at its standard rate", () => {
    const ripple = buildSequence(kept, 250, "ripple");
    const timeline = toNleTimeline(varied, ripple, options);
    // 50 frames at 27.01 fps are 1.851 s, 55.52 frames at 30.
    expect(timeline).toMatchObject({
      rate: { numerator: 30, denominator: 1 },
      startFrame: 108_000,
      sourceFrames: 278,
      recordFrames: 139,
      clips: [
        { sourceIn: 0, sourceOut: 56, recordIn: 0 },
        { sourceIn: 111, sourceOut: 194, recordIn: 56 },
      ],
    });
    const gaps = buildSequence(kept, 250, "gaps");
    expect(toNleTimeline(varied, gaps, options)).toMatchObject({
      recordFrames: 278,
      clips: [{ recordIn: 0 }, { recordIn: 111 }],
    });
  });

  it("keeps a split in a varying rate's edit", () => {
    const split = [{ start: 0, end: 50 }, { start: 50, end: 100 }];
    const sequence = buildSequence(split, 250, "ripple");
    expect(toNleTimeline(varied, sequence, options).clips).toEqual([
      { sourceIn: 0, sourceOut: 56, recordIn: 0 },
      { sourceIn: 56, sourceOut: 111, recordIn: 56 },
    ]);
  });
});
