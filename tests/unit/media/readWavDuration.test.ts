import { describe, expect, it } from "vitest";

import readWavDuration from "@/lib/media/readWavDuration";

const writeTag = (view: DataView, offset: number, tag: string) => {
  [...tag].forEach((letter, index) => {
    view.setUint8(offset + index, letter.charCodeAt(0));
  });
};

// RIFF header, a "fmt " chunk, a padded "LIST" chunk, then "data".
const buildHeader = (dataBytes: number, bytesPerSecond: number) => {
  const view = new DataView(new ArrayBuffer(12 + 24 + 13 + 8));
  writeTag(view, 0, "RIFF");
  writeTag(view, 8, "WAVE");
  writeTag(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint32(28, bytesPerSecond, true);
  writeTag(view, 36, "LIST");
  view.setUint32(40, 4, true);
  writeTag(view, 48, "data");
  view.setUint32(52, dataBytes, true);
  return new Uint8Array(view.buffer);
};

describe("readWavDuration", () => {
  it("is exact to the sample", () => {
    const monoSixteenBit = 44_100 * 2;
    const header = buildHeader(396_900 * 2, monoSixteenBit);
    expect(readWavDuration(header)).toBe(9);
  });

  it("refuses anything that isn't a WAV header", () => {
    expect(readWavDuration(new Uint8Array(4))).toBeNull();
    const mp3Start = new TextEncoder().encode("ID3 mp3 data here");
    expect(readWavDuration(mp3Start)).toBeNull();
  });

  it("refuses a header with no data chunk or no byte rate", () => {
    const header = buildHeader(1000, 0);
    expect(readWavDuration(header)).toBeNull();
    expect(readWavDuration(header.subarray(0, 40))).toBeNull();
  });
});
