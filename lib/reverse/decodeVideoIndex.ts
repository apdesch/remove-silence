import { z } from "zod";

import type { PacketTable } from "@/lib/media/videoIndex/parsePacketLines";
import type { PresentationOrder } from "./sortByPresentation";

import sortByPresentation from "./sortByPresentation";

type DecoderSetup = Readonly<{
  codec: string;
  codedWidth: number;
  codedHeight: number;
  description: Uint8Array;
}>;

type ReverseIndex = Readonly<{
  setup: DecoderSetup;
  packets: PacketTable;
  order: PresentationOrder;
}>;

type IndexHeader = Readonly<{
  codec: string | null;
  codedWidth: number;
  codedHeight: number;
  description: string;
  count: number;
  hiddenFrames: number;
}>;

const headerSchema: z.ZodType<IndexHeader> = z.object({
  codec: z.string().nullable(),
  codedWidth: z.number(),
  codedHeight: z.number(),
  description: z.string(),
  count: z.number().int().nonnegative(),
  hiddenFrames: z.number().int().nonnegative(),
});

const readHeader = (buffer: ArrayBuffer) => {
  const length = new DataView(buffer).getUint32(0, true);
  const text = new TextDecoder().decode(new Uint8Array(buffer, 8, length));
  try {
    const parsed = headerSchema.safeParse(JSON.parse(text));
    return parsed.success ? { header: parsed.data, length } : null;
  } catch {
    return null;
  }
};

// Null when the buffer is shorter than the header says.
const readPackets = (
  buffer: ArrayBuffer,
  headerLength: number,
  { count, hiddenFrames }: IndexHeader,
): PacketTable | null => {
  const start = Math.ceil((8 + headerLength) / 8) * 8;
  if (buffer.byteLength < start + 21 * count) return null;
  return {
    pts: new Float64Array(buffer, start, count),
    pos: new Float64Array(buffer, start + 8 * count, count),
    size: new Uint32Array(buffer, start + 16 * count, count),
    isKey: new Uint8Array(buffer, start + 20 * count, count),
    hiddenFrames,
  };
};

const fromBase64 = (text: string) => {
  return Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
};

const readSetup = (header: IndexHeader, codec: string): DecoderSetup => ({
  codec,
  codedWidth: header.codedWidth,
  codedHeight: header.codedHeight,
  description: fromBase64(header.description),
});

// The server's packet index (layout in encodeVideoIndex), read back. Null
// when it's damaged or the codec has no WebCodecs string.
const decodeVideoIndex = (buffer: ArrayBuffer): ReverseIndex | null => {
  const read = buffer.byteLength >= 8 ? readHeader(buffer) : null;
  const codec = read?.header.codec;
  if (!read || !codec) return null;
  const packets = readPackets(buffer, read.length, read.header);
  if (!packets) return null;
  const order = sortByPresentation(packets);
  return { setup: readSetup(read.header, codec), packets, order };
};

export type { ReverseIndex };
export default decodeVideoIndex;
