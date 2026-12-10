import type { PacketTable } from "@/lib/media/videoIndex/parsePacketLines";

type PacketTimes = Pick<PacketTable, "pts" | "hiddenFrames">;

type PresentationOrder = Readonly<{
  frameOfPacket: Int32Array;
  packetOfFrame: Uint32Array;
}>;

// Packets come in decode order; with B-frames that isn't the order they
// are shown in. Frame n is the packet with the nth smallest presentation
// time, the same count the app's frame numbers use. Frames a trim hides
// come before frame 0, so their numbers are negative.
const sortByPresentation = (times: PacketTimes): PresentationOrder => {
  const { pts, hiddenFrames } = times;
  const packets = Array.from(pts.keys());
  const shown = packets.toSorted((left, right) => {
    return (pts[left] ?? 0) - (pts[right] ?? 0);
  });
  const frameOfPacket = new Int32Array(pts.length);
  shown.forEach((packet, frame) => {
    frameOfPacket[packet] = frame - hiddenFrames;
  });
  const packetOfFrame = Uint32Array.from(shown.slice(hiddenFrames));
  return { frameOfPacket, packetOfFrame };
};

export type { PresentationOrder };
export default sortByPresentation;
