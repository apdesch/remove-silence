import { describe, expect, it } from "vitest";

import parseShownFrames from "@/lib/media/probe/parseShownFrames";

describe("parseShownFrames", () => {
  it("counts the frames and finds the first one's time", () => {
    const lines = [
      "pts_time=0.500000|flags=K__",
      "pts_time=0.633333|flags=___",
      "pts_time=0.566667|flags=___",
      "",
    ];
    const frames = parseShownFrames(lines.join("\n"));
    expect(frames).toEqual({ count: 3, startSeconds: 0.5 });
  });

  it("leaves out the frames a trim hides", () => {
    const lines = [
      "pts_time=-0.066667|flags=KD_",
      "pts_time=-0.033333|flags=_D_",
      "pts_time=0.000000|flags=___",
      "pts_time=0.033333|flags=___",
    ];
    const frames = parseShownFrames(lines.join("\n"));
    expect(frames).toEqual({ count: 2, startSeconds: 0 });
  });

  it("still counts frames whose times are missing", () => {
    const frames = parseShownFrames("pts_time=N/A|flags=K__");
    expect(frames).toEqual({ count: 1, startSeconds: null });
  });

  it("gives null when nothing is shown", () => {
    expect(parseShownFrames("")).toBeNull();
    expect(parseShownFrames("pts_time=0.000000|flags=KD_")).toBeNull();
  });
});
