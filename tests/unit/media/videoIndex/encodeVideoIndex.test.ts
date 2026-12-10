import { describe, expect, it } from "vitest";

import encodeVideoIndex from "@/lib/media/videoIndex/encodeVideoIndex";

const index = {
  codec: "avc1.64001f",
  codecName: "h264",
  codedWidth: 320,
  codedHeight: 180,
  timeBase: { numerator: 1, denominator: 12_800 },
  description: Uint8Array.from([1, 2, 3]),
  packets: {
    pts: Float64Array.from([0, 512]),
    pos: Float64Array.from([48, 3200]),
    size: Uint32Array.from([3152, 482]),
    isKey: Uint8Array.from([1, 0]),
    hiddenFrames: 0,
  },
};

describe("encodeVideoIndex", () => {
  it("writes the header, then aligned packet arrays", () => {
    const bytes = encodeVideoIndex(index);
    const view = new DataView(bytes.buffer);
    const headerLength = view.getUint32(0, true);
    const text = new TextDecoder().decode(bytes.slice(8, 8 + headerLength));
    expect(JSON.parse(text)).toMatchObject({
      codec: "avc1.64001f",
      count: 2,
      description: "AQID",
    });
    const start = Math.ceil((8 + headerLength) / 8) * 8;
    expect(new Float64Array(bytes.buffer, start, 2)[1]).toBe(512);
    expect(new Float64Array(bytes.buffer, start + 16, 2)[1]).toBe(3200);
    expect(new Uint32Array(bytes.buffer, start + 32, 2)[0]).toBe(3152);
    expect([...bytes.slice(start + 40, start + 42)]).toEqual([1, 0]);
    expect(bytes.length).toBe(start + 42);
  });
});
