import { describe, expect, it } from "vitest";

import buildDetectionSettings from "@/lib/detect/buildDetectionSettings";
import defaultDetectionValues from "@/lib/detect/defaultDetectionValues";

describe("buildDetectionSettings", () => {
  it("turns the frame-based minimum into seconds at the file's rate", () => {
    const pal = { numerator: 25, denominator: 1 };
    const settings = buildDetectionSettings(defaultDetectionValues, pal, 10.88);
    expect(settings.minimumSeconds).toBe(0.48);
    expect(settings.totalFrames).toBe(272);
  });

  it("counts audio-only files in hundredths of a second", () => {
    const hundredths = { numerator: 100, denominator: 1 };
    const settings = buildDetectionSettings(
      defaultDetectionValues,
      hundredths,
      10.9,
    );
    expect(settings.totalFrames).toBe(1090);
    expect(settings.minimumSeconds).toBe(0.12);
  });
});
