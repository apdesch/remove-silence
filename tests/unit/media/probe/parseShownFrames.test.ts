import { describe, expect, it } from "vitest";

import parseShownFrames from "@/lib/media/probe/parseShownFrames";

describe("parseShownFrames", () => {
  it("counts the frames and lists their times in order", () => {
    const lines = [
      "pts_time=0.500000|flags=K__",
      "pts_time=0.633333|flags=___",
      "pts_time=0.566667|flags=___",
      "",
    ];
    const frames = parseShownFrames(lines.join("\n"));
    expect(frames).toEqual({ count: 3, times: [0.5, 0.566667, 0.633333] });
  });

  it("leaves out the frames a trim hides", () => {
    const lines = [
      "pts_time=-0.066667|flags=KD_",
      "pts_time=-0.033333|flags=_D_",
      "pts_time=0.000000|flags=___",
      "pts_time=0.033333|flags=___",
    ];
    const frames = parseShownFrames(lines.join("\n"));
    expect(frames).toEqual({ count: 2, times: [0, 0.033333] });
  });

  it("still counts frames whose times are missing", () => {
    const frames = parseShownFrames("pts_time=N/A|flags=K__");
    expect(frames).toEqual({ count: 1, times: [] });
  });

  it("gives null when nothing is shown", () => {
    expect(parseShownFrames("")).toBeNull();
    expect(parseShownFrames("pts_time=0.000000|flags=KD_")).toBeNull();
  });
});
