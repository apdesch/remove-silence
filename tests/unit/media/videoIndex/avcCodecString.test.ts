import { describe, expect, it } from "vitest";

import avcCodecString from "@/lib/media/videoIndex/avcCodecString";

describe("avcCodecString", () => {
  it("builds avc1 from an avcC record's profile, flags and level", () => {
    const avcC = Uint8Array.from([1, 0x64, 0x00, 0x1f, 0xff]);
    expect(avcCodecString("h264", avcC)).toBe("avc1.64001f");
  });

  it("gives null for other codecs and Annex-B setup", () => {
    expect(avcCodecString("hevc", Uint8Array.from([1, 2, 3, 4]))).toBeNull();
    const annexB = Uint8Array.from([0, 0, 0, 1, 0x67]);
    expect(avcCodecString("h264", annexB)).toBeNull();
  });
});
