import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PacketTable } from "./parsePacketLines";

type KeyframeTimes = Readonly<{
  timeBase: FrameRate;
  packets: Pick<PacketTable, "pts" | "isKey">;
}>;

// The most video, in seconds, a seek may have to decode: the longest
// stretch from one keyframe to the next, or from the last to the end.
// Null with no keyframes.
const findKeyframeGap = ({ timeBase, packets }: KeyframeTimes) => {
  const keys = [...packets.pts].filter((_, index) => packets.isKey[index]);
  if (keys.length === 0) return null;
  // Not Math.max(...pts): a long video has more packets than arguments.
  const end = packets.pts.reduce((latest, time) => Math.max(latest, time));
  const stops = [...keys.toSorted((first, second) => first - second), end];
  const longest = stops.slice(1).reduce((widest, time, index) => {
    return Math.max(widest, time - (stops[index] ?? time));
  }, 0);
  return (longest * timeBase.numerator) / timeBase.denominator;
};

export default findKeyframeGap;
