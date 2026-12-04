import { describe, expect, it } from "vitest";

import parseExtradataHex from "@/lib/media/videoIndex/parseExtradataHex";

const dump = [
  "",
  "00000000: 01f4 000c ffe1 0019 67f4 000c 919b 2828  ........g.....((",
  "00000010: 33f1 b808 8000 0003 0080 0000 1907 8a14  3...............",
  "00000020: cb01 0006 68eb e3c4 4844 fff8 f800       ....h...HD....",
  "",
].join("\n");

describe("parseExtradataHex", () => {
  it("reads the bytes of ffprobe's hex dump, not its text column", () => {
    const bytes = parseExtradataHex(dump);
    expect(bytes.length).toBe(46);
    expect([...bytes.slice(0, 4)]).toEqual([0x01, 0xf4, 0x00, 0x0c]);
    expect(bytes.at(-1)).toBe(0x00);
  });

  it("gives no bytes for no dump", () => {
    expect(parseExtradataHex("").length).toBe(0);
  });
});
