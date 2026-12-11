import { describe, expect, it } from "vitest";

import parsePacketEnd from "@/lib/media/probe/parsePacketEnd";

describe("parsePacketEnd", () => {
  it("finds when the last packet ends, whatever their order", () => {
    const lines = [
      "pts_time=0.000000|duration_time=0.033000",
      "pts_time=3.960000|duration_time=0.033000",
      "pts_time=3.940000|duration_time=0.060000",
      "",
    ];
    expect(parsePacketEnd(lines.join("\n"))).toBe(4);
  });

  it("reads packets that give no length of their own", () => {
    const lines = ["pts_time=2.500000|duration_time=N/A"];
    expect(parsePacketEnd(lines.join("\n"))).toBe(2.5);
  });

  it("gives null when no packet says when it plays", () => {
    expect(parsePacketEnd("")).toBeNull();
    expect(parsePacketEnd("pts_time=N/A|duration_time=0.02")).toBeNull();
  });
});
