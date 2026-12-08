import { describe, expect, it } from "vitest";

import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";

import findReverseAction from "@/lib/timeline/findReverseAction";

const ranges = [
  { start: 10, end: 20 },
  { start: 30, end: 40 },
];

const jumping: PlayedRanges = { ranges, mode: "jump" };
const muting: PlayedRanges = { ranges, mode: "mute" };

describe("findReverseAction", () => {
  it("stays inside a kept range or with nothing removed", () => {
    expect(findReverseAction(jumping, 35, false)).toEqual({ type: "stay" });
    expect(findReverseAction(null, 25, false)).toEqual({ type: "stay" });
  });

  it("jumps back over removed material to the last kept frame", () => {
    expect(findReverseAction(jumping, 25, false)).toEqual({
      type: "jump",
      frame: 19,
    });
  });

  it("stops at the start, or starts again from the end with Loop", () => {
    expect(findReverseAction(jumping, 10, false)).toEqual({ type: "stop" });
    expect(findReverseAction(jumping, 10, true)).toEqual({
      type: "jump",
      frame: 39,
    });
  });

  it("mutes in a gap and unmutes in a clip when gaps are left", () => {
    expect(findReverseAction(muting, 25, false)).toEqual({
      type: "mute",
      isMuted: true,
    });
    expect(findReverseAction(muting, 15, false)).toEqual({
      type: "mute",
      isMuted: false,
    });
  });
});
