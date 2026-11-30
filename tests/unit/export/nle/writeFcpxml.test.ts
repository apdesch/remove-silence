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
};

const clipLines = (xml: string) => {
  const lines = xml.split("\n").map((line) => line.trim());
  return lines.filter((line) => /^<(asset-clip|gap) /.test(line));
};

describe("writeFcpxml", () => {
  it("writes the format, asset and version", () => {
    const xml = writeFcpxml(timeline, "1.9");
    expect(xml).toContain("<fcpxml version=\"1.9\">");
    expect(xml).toContain("<format id=\"r1\" frameDuration=\"1/25s\"");
    expect(xml).toContain("width=\"1920\" height=\"1080\"/>");
    expect(xml).toContain("start=\"90000/25s\" duration=\"250/25s\"");
    expect(xml).toContain("src=\"file:///interview.mov\"");
  });

  it("places ripple clips back to back from the start timecode", () => {
    expect(clipLines(writeFcpxml(timeline, "1.9"))).toEqual([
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
    const lines = clipLines(writeFcpxml(gapped, "1.9"));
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
    }, "1.11");
    expect(xml).toContain("frameDuration=\"1001/30000s\"");
    expect(xml).toContain("tcFormat=\"DF\"");
    expect(xml).toContain("duration=\"50050/30000s\"");
  });
});
