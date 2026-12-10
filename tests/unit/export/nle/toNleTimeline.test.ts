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
    audio: {
      channels: 2,
      sampleRate: 48_000,
      trackCount: 1,
      trackName: null,
    },
    video: {
      frameRate: { numerator: 25, denominator: 1 },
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
});
