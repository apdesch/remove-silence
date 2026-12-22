import { describe, expect, it } from "vitest";

import getColumnSpan from "@/lib/waveform/getColumnSpan";

const frames = 1000;

describe("getColumnSpan", () => {
  it("numbers columns from the file's start, not the view's edge", () => {
    const view = { firstFrame: 101, lastFrame: 201 };
    expect(getColumnSpan(frames, view, 10)).toEqual({ first: 10, end: 21 });
  });

  it("keeps a column's number while the view scrolls part of one", () => {
    const before = { firstFrame: 100, lastFrame: 200 };
    const after = { firstFrame: 104, lastFrame: 204 };
    expect(getColumnSpan(frames, before, 10)?.first).toBe(10);
    expect(getColumnSpan(frames, after, 10)?.first).toBe(10);
  });

  it("draws only whole columns at the file's end", () => {
    const view = { firstFrame: 0, lastFrame: 1000 };
    expect(getColumnSpan(598, view, 10)).toEqual({ first: 0, end: 59 });
  });

  it("gives nothing when the file is out of view", () => {
    const view = { firstFrame: 2000, lastFrame: 3000 };
    expect(getColumnSpan(frames, view, 10)).toBeNull();
  });
});
