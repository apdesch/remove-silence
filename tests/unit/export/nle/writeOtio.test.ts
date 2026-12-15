import { describe, expect, it } from "vitest";

import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";

import writeOtio from "@/lib/export/nle/writeOtio";

const timeline: NleTimeline = {
  name: "interview",
  fileName: "interview.mov",
  rate: { numerator: 30000, denominator: 1001 },
  isDropFrame: true,
  startFrame: 107_892,
  sourceFrames: 300,
  recordFrames: 125,
  clips: [
    { sourceIn: 0, sourceOut: 50, recordIn: 0 },
    { sourceIn: 100, sourceOut: 175, recordIn: 50 },
  ],
  crossfades: [],
  video: { width: 1920, height: 1080 },
  channels: 2,
  sampleRate: 48_000,
};

type Item = {
  OTIO_SCHEMA: string;
  source_range: { start_time: { value: number }; duration: { value: number } };
};

const parse = (text: string) => JSON.parse(text);

describe("writeOtio", () => {
  it("writes a timeline at the file's rate and start", () => {
    const otio = parse(writeOtio(timeline));
    expect(otio.OTIO_SCHEMA).toBe("Timeline.1");
    expect(otio.name).toBe("interview-cut");
    expect(otio.global_start_time).toEqual({
      OTIO_SCHEMA: "RationalTime.1",
      rate: 30000 / 1001,
      value: 108_000,
    });
    const kinds = otio.tracks.children.map((track: { kind: string }) => {
      return track.kind;
    });
    expect(kinds).toEqual(["Video", "Audio"]);
  });

  it("orders the clips back to back", () => {
    const [video] = parse(writeOtio(timeline)).tracks.children;
    const items: Item[] = video.children;
    expect(items.map((item) => item.OTIO_SCHEMA))
      .toEqual(["Clip.1", "Clip.1"]);
    expect(items[1]?.source_range.start_time.value).toBe(107_992);
    expect(items[1]?.source_range.duration.value).toBe(75);
  });

  it("points the clip at the file by name", () => {
    const [video] = parse(writeOtio(timeline)).tracks.children;
    const reference = video.children[0].media_reference;
    expect(reference.target_url).toBe("interview.mov");
    expect(reference.available_range.duration.value).toBe(300);
  });

  it("leaves spaces and accents in the name as they are", () => {
    const fileName = "Día 1 (take #2).mov";
    const [video] = parse(writeOtio({ ...timeline, fileName })).tracks.children;
    expect(video.children[0].media_reference.target_url).toBe(fileName);
  });

  it("writes only audio for an audio file", () => {
    const otio = parse(writeOtio({ ...timeline, video: null }));
    expect(otio.tracks.children).toHaveLength(1);
    expect(otio.tracks.children[0].kind).toBe("Audio");
  });

  describe("with crossfades", () => {
    const ripple: NleTimeline = {
      ...timeline,
      recordFrames: 125,
      clips: [
        { sourceIn: 0, sourceOut: 50, recordIn: 0 },
        { sourceIn: 100, sourceOut: 175, recordIn: 50 },
      ],
      crossfades: [{ start: 48, frames: 4 }],
    };

    const twoFrames = {
      OTIO_SCHEMA: "RationalTime.1",
      rate: 30000 / 1001,
      value: 2,
    };

    const point = (at: string) => ({ Time: at, Value: at });

    // Avid rejects a crossfade without these (#257).
    const avidDissolve = {
      CutPoint: 2,
      PointList: [point("0/1"), point("1/1")],
      OperationGroup: {
        Operation: {
          Name: "Audio Dissolve",
          Description: "Audio Dissolve",
          Identification: "0c3bea41-fc05-11d2-8a29-0050040ef7d2",
          DataDefinition: { Name: "Sound" },
          IsTimeWarp: false,
          Bypass: 1,
          NumberInputs: 2,
          OperationCategory: "OperationCategory_Effect",
        },
      },
    };

    // As Resolve writes its own crossfade (#135).
    it("puts a crossfade between the audio clips", () => {
      const [, audio] = parse(writeOtio(ripple)).tracks.children;
      const items: Item[] = audio.children;
      expect(items.map((item) => item.OTIO_SCHEMA))
        .toEqual(["Clip.1", "Transition.1", "Clip.1"]);
      expect(audio.children[1]).toEqual({
        OTIO_SCHEMA: "Transition.1",
        name: "Cross Fade 0 dB",
        transition_type: "SMPTE_Dissolve",
        in_offset: twoFrames,
        out_offset: twoFrames,
        metadata: { AAF: avidDissolve },
      });
    });

    it("keeps the clips' ranges and the picture's cuts", () => {
      const [video, audio] = parse(writeOtio(ripple)).tracks.children;
      const ranges = (items: Item[]) => {
        return items
          .filter((item) => item.OTIO_SCHEMA === "Clip.1")
          .map((item) => item.source_range.start_time.value);
      };
      expect(ranges(audio.children)).toEqual([107_892, 107_992]);
      expect(ranges(video.children)).toEqual([107_892, 107_992]);
      expect(video.children).toHaveLength(2);
    });
  });

  describe("its start", () => {
    const readStart = (changes: Partial<NleTimeline>) => {
      const otio = parse(writeOtio({ ...timeline, ...changes }));
      return otio.global_start_time.value;
    };

    it("starts a drop-frame timeline where Resolve reads its timecode", () => {
      // 01:00:00;00, read as non-drop.
      expect(readStart({})).toBe(108_000);
      const at5994 = { numerator: 60000, denominator: 1001 };
      expect(readStart({ rate: at5994, startFrame: 215_784 })).toBe(216_000);
    });

    it("starts any other timeline at its own frame", () => {
      expect(readStart({ isDropFrame: false })).toBe(107_892);
      const rate = { numerator: 25, denominator: 1 };
      expect(readStart({ isDropFrame: false, rate, startFrame: 90_000 }))
        .toBe(90_000);
      expect(readStart({ startFrame: 0 })).toBe(0);
    });
  });
});
