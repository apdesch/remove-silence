import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PacketTable } from "./parsePacketLines";

type VideoIndex = Readonly<{
  codec: string | null;
  codecName: string;
  codedWidth: number;
  codedHeight: number;
  timeBase: FrameRate;
  description: Uint8Array;
  packets: PacketTable;
}>;

const bytesPerPacket = 8 + 8 + 4 + 1;

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

const describe = (index: VideoIndex) => {
  return JSON.stringify({
    codec: index.codec,
    codecName: index.codecName,
    codedWidth: index.codedWidth,
    codedHeight: index.codedHeight,
    timeBase: index.timeBase,
    description: toBase64(index.description),
    count: index.packets.pts.length,
    hiddenFrames: index.packets.hiddenFrames,
  });
};

const writePackets = (bytes: Uint8Array, start: number, table: PacketTable) => {
  const count = table.pts.length;
  bytes.set(new Uint8Array(table.pts.buffer), start);
  bytes.set(new Uint8Array(table.pos.buffer), start + 8 * count);
  bytes.set(new Uint8Array(table.size.buffer), start + 16 * count);
  bytes.set(table.isKey, start + 20 * count);
};

// One binary file: a 4-byte header length, the JSON header from byte 8,
// then, from the next multiple of 8, the packet times (Float64), byte
// positions (Float64), sizes (Uint32) and keyframe flags (Uint8), widest
// first so each typed array starts aligned. Little-endian, as on every
// machine a browser runs on.
const encodeVideoIndex = (index: VideoIndex) => {
  const header = new TextEncoder().encode(describe(index));
  const dataStart = Math.ceil((8 + header.length) / 8) * 8;
  const count = index.packets.pts.length;
  const bytes = new Uint8Array(dataStart + count * bytesPerPacket);
  new DataView(bytes.buffer).setUint32(0, header.length, true);
  bytes.set(header, 8);
  writePackets(bytes, dataStart, index.packets);
  return bytes;
};

export type { VideoIndex };
export default encodeVideoIndex;
