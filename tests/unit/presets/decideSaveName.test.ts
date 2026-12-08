import { describe, expect, it } from "vitest";

import decideSaveName from "@/lib/presets/decideSaveName";

const values = {
  thresholdDb: -40,
  preHeadFrames: 3,
  postTailFrames: 5,
  minimumFrames: 12,
};

const presets = [{ name: "Podcast", values }];

describe("decideSaveName", () => {
  it("saves a new name and asks to replace an existing one", () => {
    expect(decideSaveName(presets, " Interview ")).toBe("save");
    expect(decideSaveName(presets, "Podcast")).toBe("replace");
  });

  it("refuses an empty or too-long name", () => {
    expect(decideSaveName(presets, "   ")).toBe("invalid");
    expect(decideSaveName(presets, "x".repeat(41))).toBe("invalid");
  });

  it("stops at 20 presets", () => {
    const full = Array.from({ length: 20 }, (_, at) => ({
      name: `P${at}`,
      values,
    }));
    expect(decideSaveName(full, "New")).toBe("full");
    expect(decideSaveName(full, "P3")).toBe("replace");
  });
});
