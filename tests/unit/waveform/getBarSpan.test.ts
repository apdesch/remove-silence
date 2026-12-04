import { describe, expect, it } from "vitest";

import getBarSpan from "@/lib/waveform/getBarSpan";

const clip = { sourceStart: 0, sourceEnd: 1000, sequenceStart: 0 };

describe("getBarSpan", () => {
  it("numbers bars from the file's start, not the view's edge", () => {
    const view = { firstFrame: 101, lastFrame: 201 };
    expect(getBarSpan(clip, view, 10)).toEqual({ first: 10, end: 21 });
  });

  it("keeps a bar's number while the view scrolls by part of a bar", () => {
    const before = getBarSpan(clip, { firstFrame: 100, lastFrame: 200 }, 10);
    const after = getBarSpan(clip, { firstFrame: 104, lastFrame: 204 }, 10);
    expect(before?.first).toBe(10);
    expect(after?.first).toBe(10);
  });

  it("draws only whole bars inside a trimmed clip", () => {
    const trimmed = { sourceStart: 355, sourceEnd: 598, sequenceStart: 0 };
    const view = { firstFrame: 0, lastFrame: 1000 };
    expect(getBarSpan(trimmed, view, 10)).toEqual({ first: 36, end: 59 });
  });

  it("gives nothing for a clip out of view", () => {
    const view = { firstFrame: 2000, lastFrame: 3000 };
    expect(getBarSpan(clip, view, 10)).toBeNull();
  });
});
