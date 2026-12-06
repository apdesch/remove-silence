import type { MeterChannel } from "./silentChannel";

// A bar is still when this frame changed nothing, its hold line sits on the
// bar instead of waiting to drop, and its clip light is out or still being
// lit by the audio under the playhead (paused on a clip).
const isChannelAtRest = (
  previous: MeterChannel | undefined,
  next: MeterChannel,
  now: number,
) => {
  if (!previous) return false;
  if (next.level !== previous.level) return false;
  if (next.hold !== previous.hold) return false;
  if (next.hold > next.level) return false;
  return now >= next.clipUntil || next.clipUntil > previous.clipUntil;
};

// Whether another frame would paint the same meter, so the loop can stop
// until the playhead moves again.
const isMeterAtRest = (
  previous: readonly MeterChannel[],
  next: readonly MeterChannel[],
  now: number,
) => {
  if (previous.length !== next.length) return false;
  return next.every((channel, index) => {
    return isChannelAtRest(previous[index], channel, now);
  });
};

export default isMeterAtRest;
