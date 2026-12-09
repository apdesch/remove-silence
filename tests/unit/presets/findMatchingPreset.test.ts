import { describe, expect, it } from "vitest";

import findMatchingPreset from "@/lib/presets/findMatchingPreset";

const values = {
  thresholdDb: -40,
  preHeadFrames: 3,
  postTailFrames: 5,
  minimumFrames: 12,
};

const presets = [
  { name: "Default", values },
  { name: "Tight", values: { ...values, postTailFrames: 2 } },
];

describe("findMatchingPreset", () => {
  it("finds the preset whose values all match", () => {
    const tight = { ...values, postTailFrames: 2 };
    expect(findMatchingPreset(presets, tight)?.name).toBe("Tight");
  });

  it("gives null for values that match none", () => {
    const custom = { ...values, thresholdDb: -41 };
    expect(findMatchingPreset(presets, custom)).toBeNull();
  });
});
