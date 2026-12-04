import { describe, expect, it } from "vitest";

import fitPicture from "@/lib/reverse/fitPicture";

describe("fitPicture", () => {
  it("letterboxes a wide picture in a tall canvas", () => {
    const box = fitPicture({ width: 1920, height: 1080 }, {
      width: 400,
      height: 400,
    });
    expect(box).toEqual({
      x: 0,
      y: 88,
      width: 400,
      height: 225,
    });
  });

  it("pillarboxes a tall picture in a wide canvas", () => {
    const box = fitPicture({ width: 1080, height: 1920 }, {
      width: 800,
      height: 400,
    });
    expect(box).toEqual({
      x: 288,
      y: 0,
      width: 225,
      height: 400,
    });
  });
});
