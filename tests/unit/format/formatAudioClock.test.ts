import { describe, expect, it } from "vitest";

import formatAudioClock from "@/lib/format/formatAudioClock";

describe("formatAudioClock", () => {
  it("shows hours, minutes, seconds and hundredths like a DAW", () => {
    expect(formatAudioClock(0)).toBe("0:00:00.00");
    expect(formatAudioClock(1234)).toBe("0:00:12.34");
    expect(formatAudioClock(366_105)).toBe("1:01:01.05");
  });

  it("never shows NaN", () => {
    expect(formatAudioClock(Number.NaN)).toBe("-:--:--.--");
    expect(formatAudioClock(-1)).toBe("-:--:--.--");
  });
});
