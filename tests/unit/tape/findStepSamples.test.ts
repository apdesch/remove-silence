import { describe, expect, it } from "vitest";

import findStepSamples from "@/lib/tape/findStepSamples";
import frameAtSample from "@/lib/tape/frameAtSample";

const film = { numerator: 24000, denominator: 1001 };
const ntsc = { numerator: 30000, denominator: 1001 };
const pal = { numerator: 25, denominator: 1 };
const audio = { numerator: 100, denominator: 1 };

describe("findStepSamples", () => {
  it("gives a video frame's exact samples", () => {
    expect(findStepSamples(0, pal, true)).toEqual({ start: 0, end: 1920 });
    expect(findStepSamples(121, film, true)).toEqual({
      start: 242_242,
      end: 244_244,
    });
  });

  it("keeps to its frame where a frame isn't whole samples", () => {
    for (let frame = 0; frame < 200; frame += 1) {
      const { start, end } = findStepSamples(frame, ntsc, true);
      expect(frameAtSample(start, ntsc)).toBe(frame);
      expect(frameAtSample(end - 1, ntsc)).toBe(frame);
      expect(frameAtSample(end, ntsc)).toBe(frame + 1);
    }
  });

  it("gives 40 ms from the step in an audio file", () => {
    expect(findStepSamples(50, audio, false)).toEqual({
      start: 24_000,
      end: 25_920,
    });
  });
});
