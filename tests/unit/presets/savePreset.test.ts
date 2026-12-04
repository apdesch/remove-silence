import { describe, expect, it } from "vitest";

import savePreset from "@/lib/presets/savePreset";

const values = {
  thresholdDb: -40,
  preHeadFrames: 3,
  postTailFrames: 5,
  minimumFrames: 12,
};

describe("savePreset", () => {
  it("adds a new name at the end", () => {
    const saved = savePreset([{ name: "A", values }], { name: "B", values });
    expect(saved.map((preset) => preset.name)).toEqual(["A", "B"]);
  });

  it("replaces a preset with the same name in place", () => {
    const louder = { ...values, thresholdDb: -30 };
    const saved = savePreset(
      [
        { name: "A", values },
        { name: "B", values },
      ],
      { name: "A", values: louder },
    );
    expect(saved).toEqual([
      { name: "A", values: louder },
      { name: "B", values },
    ]);
  });
});
