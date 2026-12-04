import { describe, expect, it } from "vitest";

import parsePacketLines from "@/lib/media/videoIndex/parsePacketLines";

describe("parsePacketLines", () => {
  it("reads fields by name, in decode order", () => {
    const table = parsePacketLines([
      "pts=0|dts=-1024|size=3152|pos=48|flags=K__",
      "flags=___|size=482|pos=3200|pts=2048|dts=-512",
      "",
    ].join("\n"));
    expect([...(table?.pts ?? [])]).toEqual([0, 2048]);
    expect([...(table?.pos ?? [])]).toEqual([48, 3200]);
    expect([...(table?.size ?? [])]).toEqual([3152, 482]);
    expect([...(table?.isKey ?? [])]).toEqual([1, 0]);
  });

  it("uses the decode time when a packet has no presentation time", () => {
    const table = parsePacketLines("pts=N/A|dts=512|size=9|pos=7|flags=___");
    expect(table?.pts[0]).toBe(512);
  });

  it("gives null when a packet has no byte position, or for nothing", () => {
    expect(parsePacketLines("pts=0|size=9|pos=N/A|flags=K__")).toBeNull();
    expect(parsePacketLines("")).toBeNull();
  });
});
