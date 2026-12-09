import { describe, expect, it } from "vitest";

import judgeHandover from "@/lib/skip/judgeHandover";

describe("judgeHandover", () => {
  it("hands over once the clip has ended and the next is reached", () => {
    expect(judgeHandover({ left: 0, short: 0 })).toBe("now");
    expect(judgeHandover({ left: -0.04, short: -0.01 })).toBe("now");
  });

  it("never hands over before the next clip's first frame", () => {
    expect(judgeHandover({ left: 0, short: 0.001 })).toBe("wait");
    expect(judgeHandover({ left: -0.2, short: 0.02 })).toBe("wait");
  });

  it("never hands over while the clip still has frames to play", () => {
    expect(judgeHandover({ left: 0.02, short: 0 })).toBe("wait");
  });

  it("gives up when the players are too far apart", () => {
    expect(judgeHandover({ left: -0.26, short: 0.1 })).toBe("lost");
    expect(judgeHandover({ left: 3, short: 0.1 })).toBe("lost");
  });
});
