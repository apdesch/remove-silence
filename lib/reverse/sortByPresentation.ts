type PresentationOrder = Readonly<{
  frameOfPacket: Uint32Array;
  packetOfFrame: Uint32Array;
}>;

// Packets come in decode order; with B-frames that isn't the order they
// are shown in. Frame n is the packet with the nth smallest presentation
// time, the same count the app's frame numbers use.
const sortByPresentation = (pts: Float64Array): PresentationOrder => {
  const packets = Array.from(pts.keys());
  const shown = packets.toSorted((left, right) => {
    return (pts[left] ?? 0) - (pts[right] ?? 0);
  });
  const frameOfPacket = new Uint32Array(pts.length);
  shown.forEach((packet, frame) => {
    frameOfPacket[packet] = frame;
  });
  return { frameOfPacket, packetOfFrame: Uint32Array.from(shown) };
};

export type { PresentationOrder };
export default sortByPresentation;
