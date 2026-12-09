import { describe, expect, it } from "vitest";

import followScrub from "@/lib/meter/followScrub";

// 25 frames a second: half a frame is 0.02 s.
const frameSeconds = 0.04;

describe("followScrub", () => {
  it("hears nothing on the press, and starts from there", () => {
    expect(followScrub(null, 3, frameSeconds)).toEqual({
      heardSeconds: 3,
      isHeard: false,
    });
  });

  it("hears a move of half a frame or more, and moves on with it", () => {
    expect(followScrub(3, 3.02, frameSeconds)).toEqual({
      heardSeconds: 3.02,
      isHeard: true,
    });
  });

  it("hears a move backward the same way", () => {
    expect(followScrub(3, 2.9, frameSeconds)).toEqual({
      heardSeconds: 2.9,
      isHeard: true,
    });
  });

  it("ignores a nudge under half a frame, and stays where it heard", () => {
    expect(followScrub(3, 3.019, frameSeconds)).toEqual({
      heardSeconds: 3,
      isHeard: false,
    });
  });

  it("hears a slow drag once its nudges add up to half a frame", () => {
    const first = followScrub(3, 3.01, frameSeconds);
    const second = followScrub(first.heardSeconds, 3.02, frameSeconds);
    expect(second.isHeard).toBe(true);
  });
});
