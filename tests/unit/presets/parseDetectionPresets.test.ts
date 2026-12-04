import { describe, expect, it } from "vitest";

import parseDetectionPresets from "@/lib/presets/parseDetectionPresets";

const values = {
  thresholdDb: -45,
  preHeadFrames: 4,
  postTailFrames: 6,
  minimumFrames: 15,
};

describe("parseDetectionPresets", () => {
  it("reads saved presets, trimming names", () => {
    const text = JSON.stringify([{ name: "  Podcast ", values }]);
    expect(parseDetectionPresets(text)).toEqual([{ name: "Podcast", values }]);
  });

  it("clamps values to the slider ranges", () => {
    const wild = { ...values, thresholdDb: 12, minimumFrames: 0.4 };
    const [preset] = parseDetectionPresets(
      JSON.stringify([{ name: "Loud", values: wild }]),
    );
    expect(preset?.values.thresholdDb).toBe(0);
    expect(preset?.values.minimumFrames).toBe(1);
  });

  it("drops broken entries and repeats, and keeps at most 20", () => {
    const text = JSON.stringify([
      { name: "", values },
      { name: "No values" },
      { name: "A", values },
      { name: "A", values: { ...values, thresholdDb: -30 } },
    ]);
    expect(parseDetectionPresets(text)).toEqual([{ name: "A", values }]);
    const many = Array.from({ length: 25 }, (_, at) => ({
      name: `P${at}`,
      values,
    }));
    expect(parseDetectionPresets(JSON.stringify(many))).toHaveLength(20);
  });

  it("gives nothing for missing or unreadable storage", () => {
    expect(parseDetectionPresets(null)).toEqual([]);
    expect(parseDetectionPresets("{not json")).toEqual([]);
    expect(parseDetectionPresets('{"name":"A"}')).toEqual([]);
  });
});
