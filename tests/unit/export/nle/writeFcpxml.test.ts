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
  video: { width: 1920, height: 1080 },
  channels: 2,
  sampleRate: 48_000,
};

const resolve = { version: "1.9", namesFormats: false };
const finalCut = { version: "1.11", namesFormats: true };

const clipLines = (xml: string) => {
  const lines = xml.split("\n").map((line) => line.trim());
  return lines.filter((line) => /^<(asset-clip|gap) /.test(line));
};

describe("writeFcpxml", () => {
  it("writes the format, asset and version", () => {
    const xml = writeFcpxml(timeline, resolve);
    expect(xml).toContain("<fcpxml version=\"1.9\">");
    expect(xml).toContain("<format id=\"r1\" frameDuration=\"1/25s\"");
    expect(xml).toContain("width=\"1920\" height=\"1080\"/>");
    expect(xml).toContain("start=\"90000/25s\" duration=\"250/25s\"");
    expect(xml).toContain("src=\"interview.mov\"");
  });

  // Final Cut's own export of a 44.1 kHz file says 44100 and 44.1k (#136).
  it("states the file's own audio sample rate", () => {
    const at44k = { ...timeline, sampleRate: 44_100 };
    const xml = writeFcpxml(at44k, finalCut);
    expect(xml).toContain("audioRate=\"44100\"");
    expect(xml).toContain("audioRate=\"44.1k\"");
    const at48k = writeFcpxml(timeline, finalCut);
    expect(at48k).toContain("audioRate=\"48000\"");
    expect(at48k).toContain("audioRate=\"48k\"");
  });

  it("gives a rate editors don't offer for projects a 48k project", () => {
    const xml = writeFcpxml({ ...timeline, sampleRate: 22_050 }, resolve);
    expect(xml).toContain("audioRate=\"22050\"");
    expect(xml).toContain("audioRate=\"48k\"");
  });

  it("places ripple clips back to back from the start timecode", () => {
    expect(clipLines(writeFcpxml(timeline, resolve))).toEqual([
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
    const lines = clipLines(writeFcpxml(gapped, resolve));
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
    }, finalCut);
    expect(xml).toContain("frameDuration=\"1001/30000s\"");
    expect(xml).toContain("tcFormat=\"DF\"");
    expect(xml).toContain("duration=\"50050/30000s\"");
  });

  it("names a standard format for Final Cut, not for Resolve", () => {
    const named = "<format id=\"r1\" name=\"FFVideoFormat1080p25\"";
    expect(writeFcpxml(timeline, finalCut)).toContain(named);
    expect(writeFcpxml(timeline, resolve)).not.toContain("name=\"FF");
  });

  it("gives Final Cut a named 1080p project for an odd size", () => {
    const small = { ...timeline, video: { width: 640, height: 360 } };
    const xml = writeFcpxml(small, finalCut);
    expect(xml).toContain("<format id=\"r1\" frameDuration=\"1/25s\" "
      + "width=\"640\" height=\"360\"/>");
    expect(xml).toContain("<format id=\"r3\" name=\"FFVideoFormat1080p25\" "
      + "frameDuration=\"1/25s\" width=\"1920\" height=\"1080\"/>");
    expect(xml).toContain("<sequence format=\"r3\"");
    expect(xml).toContain("ref=\"r2\"");
  });

  it("keeps an unnamed rate on the file's own format", () => {
    const odd = { ...timeline, rate: { numerator: 15, denominator: 1 } };
    const xml = writeFcpxml(odd, finalCut);
    expect(xml).not.toContain("name=\"FF");
    expect(xml).toContain("<sequence format=\"r1\"");
  });
});
