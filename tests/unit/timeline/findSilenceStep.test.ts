import { describe, expect, it } from "vitest";

import findSilenceStep from "@/lib/timeline/findSilenceStep";

const silences = [
  { start: 200, end: 350 },
  { start: 600, end: 700 },
  { start: 900, end: 1000 },
];

describe("findSilenceStep", () => {
  it("numbers the next silence ahead and has no previous at the start", () => {
    expect(findSilenceStep(silences, 0)).toEqual({
      current: 0,
      previous: null,
      next: 200,
    });
  });

  it("numbers the silence under the frame", () => {
    const step = findSilenceStep(silences, 650);
    expect(step).toEqual({ current: 1, previous: 600, next: 900 });
  });

  it("steps back past a silence's own start", () => {
    const step = findSilenceStep(silences, 600);
    expect(step).toEqual({ current: 1, previous: 200, next: 900 });
  });

  it("keeps the last number past the last silence", () => {
    const step = findSilenceStep(silences, 1000);
    expect(step).toEqual({ current: 2, previous: 900, next: null });
  });
});
