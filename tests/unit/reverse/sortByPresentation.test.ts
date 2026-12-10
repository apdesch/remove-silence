import { describe, expect, it } from "vitest";

import sortByPresentation from "@/lib/reverse/sortByPresentation";

describe("sortByPresentation", () => {
  it("maps decode order to the order frames are shown in", () => {
    // I P B B, as B-frames are stored: the P is decoded before them.
    const order = sortByPresentation({
      pts: Float64Array.from([0, 3, 1, 2]),
      hiddenFrames: 0,
    });
    expect([...order.frameOfPacket]).toEqual([0, 3, 1, 2]);
    expect([...order.packetOfFrame]).toEqual([0, 2, 3, 1]);
  });

  it("starts at the first frame shown, past the ones a trim hides", () => {
    const order = sortByPresentation({
      pts: Float64Array.from([-2, 1, -1, 0]),
      hiddenFrames: 2,
    });
    expect([...order.frameOfPacket]).toEqual([-2, 1, -1, 0]);
    expect([...order.packetOfFrame]).toEqual([3, 1]);
  });
});
