import { describe, expect, it } from "vitest";
import type { NleTimeline } from "@/lib/export/nle/toNleTimeline";
import writeFcp7Xml from "@/lib/export/nle/writeFcp7Xml";

const timeline: NleTimeline = {
  name: "Q&A",
  fileName: "Q&A.mov",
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

const count = (text: string, pattern: RegExp) => {
  return text.match(pattern)?.length ?? 0;
};

describe("writeFcp7Xml", () => {
  it("writes an xmeml sequence at the file's rate and timecode", () => {
    const xml = writeFcp7Xml(timeline);
    expect(xml).toMatch(/^<\?xml[^\n]*\n<!DOCTYPE xmeml>\n<xmeml version="4">/);
    expect(xml).toContain("<name>Q&amp;A-cut</name>");
    expect(xml).toContain("<string>01:00:00:00</string>");
    expect(xml).toContain("<frame>90000</frame>");
    expect(xml).toContain("<timebase>25</timebase>");
  });

  it("places each clip on a video track and two audio tracks", () => {
    const xml = writeFcp7Xml(timeline);
    expect(count(xml, /<clipitem /g)).toBe(6);
    expect(xml).toContain("<clipitem id=\"video-2\">");
    expect(xml).toContain("<clipitem id=\"audio-2-2\">");
    expect(count(xml, /<start>50<\/start>/g)).toBe(3);
    expect(count(xml, /<end>125<\/end>/g)).toBe(3);
    expect(count(xml, /<in>100<\/in>/g)).toBe(3);
  });

  it("describes the file once, then refers to it", () => {
    const xml = writeFcp7Xml(timeline);
    expect(count(xml, /<file id="file-1">/g)).toBe(1);
    expect(count(xml, /<file id="file-1"\/>/g)).toBe(5);
    expect(xml).toContain("<pathurl>file://localhost/Q%26A.mov</pathurl>");
  });

  it("marks 29.97 drop-frame as NTSC and DF", () => {
    const xml = writeFcp7Xml({
      ...timeline,
      rate: { numerator: 30000, denominator: 1001 },
      isDropFrame: true,
      startFrame: 0,
    });
    expect(xml).toContain("<timebase>30</timebase>");
    expect(xml).toContain("<ntsc>TRUE</ntsc>");
    expect(xml).toContain("<displayformat>DF</displayformat>");
  });

  it("writes only audio for an audio file", () => {
    const xml = writeFcp7Xml({ ...timeline, video: null, channels: 1 });
    expect(xml).not.toContain("<video>");
    expect(count(xml, /<clipitem /g)).toBe(2);
    expect(count(xml, /<file id="file-1">/g)).toBe(1);
  });
});
