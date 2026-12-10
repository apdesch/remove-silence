import { describe, expect, it } from "vitest";

import type { VideoIndex } from "@/lib/media/videoIndex/encodeVideoIndex";

import encodeVideoIndex from "@/lib/media/videoIndex/encodeVideoIndex";
import decodeVideoIndex from "@/lib/reverse/decodeVideoIndex";

const index: VideoIndex = {
  codec: "avc1.64000d",
  codecName: "h264",
  codedWidth: 320,
  codedHeight: 180,
  timeBase: { numerator: 1, denominator: 12_800 },
  description: Uint8Array.from([1, 100, 0, 13]),
  packets: {
    pts: Float64Array.from([0, 1024, 512]),
    pos: Float64Array.from([48, 3200, 3900]),
    size: Uint32Array.from([3152, 482, 47]),
    isKey: Uint8Array.from([1, 0, 0]),
    hiddenFrames: 0,
  },
};

const encoded = (value: VideoIndex) => {
  return encodeVideoIndex(value).slice().buffer;
};

describe("decodeVideoIndex", () => {
  it("reads back what the server wrote", () => {
    const decoded = decodeVideoIndex(encoded(index));
    expect(decoded?.setup).toEqual({
      codec: "avc1.64000d",
      codedWidth: 320,
      codedHeight: 180,
      description: Uint8Array.from([1, 100, 0, 13]),
    });
    expect([...(decoded?.packets.pos ?? [])]).toEqual([48, 3200, 3900]);
    expect([...(decoded?.order.packetOfFrame ?? [])]).toEqual([0, 2, 1]);
  });

  it("numbers frames from the first one shown", () => {
    const packets = { ...index.packets, hiddenFrames: 1 };
    const decoded = decodeVideoIndex(encoded({ ...index, packets }));
    expect([...(decoded?.order.packetOfFrame ?? [])]).toEqual([2, 1]);
  });

  it("gives null without a codec string or when cut short", () => {
    expect(decodeVideoIndex(encoded({ ...index, codec: null }))).toBeNull();
    const whole = encoded(index);
    expect(decodeVideoIndex(whole.slice(0, whole.byteLength - 1))).toBeNull();
    expect(decodeVideoIndex(new ArrayBuffer(4))).toBeNull();
  });
});
