import { describe, expect, it } from "vitest";

import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";

import writeFcpxml from "@/lib/export/nle/writeFcpxml";

const timeline: NleTimeline = {
  name: "interview",
  fileName: "interview.mov",
  rate: { numerator: 25, denominator: 1 },
  isDropFrame: false,
  startFrame: 90_000,
  sourceFrames: 250,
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

const clipLines = (xml: string) => {
  const lines = xml.split("\n").map((line) => line.trim());
  return lines.filter((line) => /^<(asset-clip|gap) /.test(line));
};

describe("writeFcpxml", () => {
  it("writes the format, asset and version", () => {
    const xml = writeFcpxml(timeline);
    expect(xml).toContain("<fcpxml version=\"1.11\">");
    expect(xml).toContain("<format id=\"r1\" name=\"FFVideoFormat1080p25\"");
    expect(xml).toContain("width=\"1920\" height=\"1080\"/>");
    expect(xml).toContain("start=\"90000/25s\" duration=\"250/25s\"");
    expect(xml).toContain("src=\"interview.mov\"");
  });

  // Final Cut's own export of a 44.1 kHz file says 44100 and 44.1k (#136).
  it("states the file's own audio sample rate", () => {
    const at44k = { ...timeline, sampleRate: 44_100 };
    const xml = writeFcpxml(at44k);
    expect(xml).toContain("audioRate=\"44100\"");
    expect(xml).toContain("audioRate=\"44.1k\"");
    const at48k = writeFcpxml(timeline);
    expect(at48k).toContain("audioRate=\"48000\"");
    expect(at48k).toContain("audioRate=\"48k\"");
  });

  it("gives a rate editors don't offer for projects a 48k project", () => {
    const xml = writeFcpxml({ ...timeline, sampleRate: 22_050 });
    expect(xml).toContain("audioRate=\"22050\"");
    expect(xml).toContain("audioRate=\"48k\"");
  });

  it("places ripple clips back to back from the start timecode", () => {
    expect(clipLines(writeFcpxml(timeline))).toEqual([
      "<asset-clip name=\"interview\" offset=\"90000/25s\" "
        + "start=\"90000/25s\" duration=\"50/25s\" ref=\"r2\"/>",
      "<asset-clip name=\"interview\" offset=\"90050/25s\" "
        + "start=\"90100/25s\" duration=\"75/25s\" ref=\"r2\"/>",
    ]);
  });

  it("fills the stretches between clips with gaps", () => {
    const gapped = {
      ...timeline,
      recordFrames: 250,
      clips: [
        { sourceIn: 0, sourceOut: 50, recordIn: 0 },
        { sourceIn: 100, sourceOut: 175, recordIn: 100 },
      ],
    };
    const lines = clipLines(writeFcpxml(gapped));
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain("<gap name=\"Gap\" offset=\"90050/25s\"");
    expect(lines[1]).toContain("duration=\"50/25s\"");
  });

  it("writes 29.97 times as exact fractions", () => {
    const xml = writeFcpxml({
      ...timeline,
      rate: { numerator: 30000, denominator: 1001 },
      isDropFrame: true,
      startFrame: 0,
    });
    expect(xml).toContain("frameDuration=\"1001/30000s\"");
    expect(xml).toContain("tcFormat=\"DF\"");
    expect(xml).toContain("duration=\"50050/30000s\"");
  });

  it("gives an odd size a named 1080p project", () => {
    const small = { ...timeline, video: { width: 640, height: 360 } };
    const xml = writeFcpxml(small);
    expect(xml).toContain("<format id=\"r1\" frameDuration=\"1/25s\" "
      + "width=\"640\" height=\"360\"/>");
    expect(xml).toContain("<format id=\"r3\" name=\"FFVideoFormat1080p25\" "
      + "frameDuration=\"1/25s\" width=\"1920\" height=\"1080\"/>");
    expect(xml).toContain("<sequence format=\"r3\"");
    expect(xml).toContain("ref=\"r2\"");
  });

  it("keeps an unnamed rate on the file's own format", () => {
    const odd = { ...timeline, rate: { numerator: 15, denominator: 1 } };
    const xml = writeFcpxml(odd);
    expect(xml).not.toContain("name=\"FF");
    expect(xml).toContain("<sequence format=\"r1\"");
  });

  describe("with crossfades", () => {
    const fading = { ...timeline, crossfades: [{ start: 48, frames: 4 }] };

    const lines = (xml: string) => {
      const all = xml.split("\n").map((line) => line.trim());
      return all.filter((line) => /^<\/?(video|spine|audio|transition)/.test(line));
    };

    // The layout Final Cut imported with its crossfades (#135).
    it("puts the sound in a lane under plain picture cuts", () => {
      expect(lines(writeFcpxml(fading))).toEqual([
        "<spine>",
        "<video ref=\"r2\" offset=\"90000/25s\" start=\"90000/25s\" "
          + "duration=\"50/25s\">",
        "<spine lane=\"-1\" offset=\"90000/25s\" format=\"r1\">",
        "<audio ref=\"r2\" offset=\"0s\" start=\"90000/25s\" "
          + "duration=\"50/25s\" role=\"dialogue\"/>",
        "<transition name=\"Cross Dissolve\" offset=\"48/25s\" "
          + "duration=\"4/25s\">",
        "</transition>",
        "<audio ref=\"r2\" offset=\"50/25s\" start=\"90100/25s\" "
          + "duration=\"75/25s\" role=\"dialogue\"/>",
        "</spine>",
        "</video>",
        "<video ref=\"r2\" offset=\"90050/25s\" start=\"90100/25s\" "
          + "duration=\"75/25s\"/>",
        "</spine>",
      ]);
    });

    it("names both of Final Cut's effects", () => {
      const xml = writeFcpxml(fading);
      expect(xml).toContain("<effect id=\"r4\" name=\"Cross Dissolve\" "
        + "uid=\"FxPlug:4731E73A-8DAC-4113-9A30-AE85B1761265\"/>");
      expect(xml).toContain("<effect id=\"r5\" name=\"Audio Crossfade\" "
        + "uid=\"FFAudioTransition\"/>");
      expect(xml).toContain("<filter-audio ref=\"r5\" "
        + "name=\"Audio Crossfade\"/>");
      expect(writeFcpxml(timeline)).not.toContain("<effect");
    });

    it("puts an audio file's sound in the main spine", () => {
      expect(lines(writeFcpxml({ ...fading, video: null }))).toEqual([
        "<spine>",
        "<audio ref=\"r2\" offset=\"90000/25s\" start=\"90000/25s\" "
          + "duration=\"50/25s\" role=\"dialogue\"/>",
        "<transition name=\"Cross Dissolve\" offset=\"90048/25s\" "
          + "duration=\"4/25s\">",
        "</transition>",
        "<audio ref=\"r2\" offset=\"90050/25s\" start=\"90100/25s\" "
          + "duration=\"75/25s\" role=\"dialogue\"/>",
        "</spine>",
      ]);
    });
  });
});
