import { describe, expect, it } from "vitest";

import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";

import getFollowScroll from "@/lib/timeline/getFollowScroll";

const scrollMode: FollowMode = "scroll";

const base = {
  mode: scrollMode,
  direction: 1,
  playheadX: 0,
  scrollLeft: 0,
  viewWidth: 1000,
  contentWidth: 4000,
};

describe("getFollowScroll", () => {
  it("scroll at ¾ waits until the playhead passes the mark", () => {
    expect(getFollowScroll({ ...base, playheadX: 750 })).toBeNull();
    expect(getFollowScroll({ ...base, playheadX: 751 })).toBe(1);
    const later = { ...base, playheadX: 2500, scrollLeft: 1700 };
    expect(getFollowScroll(later)).toBe(1750);
  });

  it("brings a playhead behind the view back in at ¼", () => {
    const behind = { ...base, playheadX: 1200, scrollLeft: 2000 };
    expect(getFollowScroll(behind)).toBe(950);
  });

  it("fixed keeps the playhead centered, clamped at both ends", () => {
    const mode: FollowMode = "fixed";
    const fixed = { ...base, mode };
    expect(getFollowScroll({ ...fixed, playheadX: 300 })).toBeNull();
    expect(getFollowScroll({ ...fixed, playheadX: 2000 })).toBe(1500);
    expect(getFollowScroll({ ...fixed, playheadX: 3900 })).toBe(3000);
  });

  it("off never scrolls", () => {
    const mode: FollowMode = "off";
    const off = { ...base, mode };
    expect(getFollowScroll({ ...off, playheadX: 3900 })).toBeNull();
  });

  it("mirrors it backward: kept a quarter in from the left", () => {
    const back = { ...base, direction: -1, scrollLeft: 1000 };
    expect(getFollowScroll({ ...back, playheadX: 1250 })).toBeNull();
    expect(getFollowScroll({ ...back, playheadX: 1249 })).toBe(999);
    expect(getFollowScroll({ ...back, playheadX: 2500 })).toBe(1750);
  });
});
