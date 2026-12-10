import type { PacketTable } from "@/lib/media/videoIndex/parsePacketLines";
import type { PresentationOrder } from "./sortByPresentation";

type RunIndex = Readonly<{ packets: PacketTable; order: PresentationOrder }>;

type Run = Readonly<{
  firstPacket: number;
  lastPacket: number;
  byteStart: number;
  byteEnd: number;
  firstFrame: number;
  lastFrame: number;
  keptFrames: readonly number[];
}>;

const maxBitmaps = 240;

const findKeyBefore = (isKey: Uint8Array, packet: number) => {
  for (let at = packet; at > 0; at -= 1) if (isKey[at]) return at;
  return 0;
};

// With B-frames, the frames just before a reference frame are decoded
// after it, so the run ends at the last packet of any frame it shows.
const findLastPacket = (order: PresentationOrder, from: number, to: number) => {
  return Math.max(0, ...order.packetOfFrame.subarray(from, to + 1));
};

// One range request covers the run; audio packets in between are fetched
// too and skipped when slicing.
const byteSpan = (packets: PacketTable, first: number, last: number) => {
  let byteStart = Number.POSITIVE_INFINITY;
  let byteEnd = 0;
  for (let at = first; at <= last; at += 1) {
    const pos = packets.pos[at] ?? 0;
    byteStart = Math.min(byteStart, pos);
    byteEnd = Math.max(byteEnd, pos + (packets.size[at] ?? 0));
  }
  return { byteStart, byteEnd };
};

// Every nth frame, counting back from the one asked for, so a long GOP
// (screen recordings can run 10 s) stays within 240 held pictures.
const keepFrames = (firstFrame: number, lastFrame: number) => {
  const step = Math.ceil((lastFrame - firstFrame + 1) / maxBitmaps);
  const count = Math.floor((lastFrame - firstFrame) / step) + 1;
  return Array.from({ length: count }, (_, at) => lastFrame - at * step);
};

// The packets to decode, forward, to show a frame and the ones before it
// back to its keyframe. Frames shown before the keyframe but decoded after
// it (open GOPs) need the previous GOP, so they belong to the run before.
const planRun = (index: RunIndex, frame: number): Run | null => {
  const packet = index.order.packetOfFrame[frame];
  if (packet === undefined) return null;
  const firstPacket = findKeyBefore(index.packets.isKey, packet);
  const keyFrame = index.order.frameOfPacket[firstPacket] ?? 0;
  const firstFrame = Math.max(keyFrame, 0);
  const lastPacket = findLastPacket(index.order, firstFrame, frame);
  return {
    firstPacket,
    lastPacket,
    ...byteSpan(index.packets, firstPacket, lastPacket),
    firstFrame,
    lastFrame: frame,
    keptFrames: keepFrames(firstFrame, frame),
  };
};

export type { Run };
export default planRun;
