import type { MeterChannel } from "./silentChannel";

import silentChannel from "./silentChannel";

type MeterTime = Readonly<{ now: number; elapsed: number }>;

// Full scale to the floor in 1.5 s: quick enough to drop in the gaps
// between words, steady enough to read (#167).
const fallMilliseconds = 1500;
const fallPerMillisecond = -silentChannel.level / fallMilliseconds;
const holdMilliseconds = 2000;
// The analysis audio is resampled, which can shave a clipped peak a little.
const clipDecibels = -0.1;

type Hold = Readonly<{ hold: number; holdUntil: number }>;
type Heard = Readonly<{ peak: number; level: number }>;

// A new highest peak holds for 2 s; once that runs out, the hold rides on
// the falling bar until the next peak reaches it.
const nextHold = (channel: MeterChannel, now: number, heard: Heard): Hold => {
  const holdUntil = now + holdMilliseconds;
  if (heard.peak >= channel.hold) return { hold: heard.peak, holdUntil };
  if (now < channel.holdUntil) return channel;
  return { hold: heard.level, holdUntil: channel.holdUntil };
};

// Rises at once, falls smoothly, holds its highest peak for 2 s, and keeps
// the clip light on for 2 s after the last clip.
const stepMeter = (
  channel: MeterChannel,
  peak: number,
  { now, elapsed }: MeterTime,
): MeterChannel => {
  const heard = Math.max(peak, silentChannel.level);
  const fallen = channel.level - fallPerMillisecond * Math.max(elapsed, 0);
  const level = Math.max(heard, fallen);
  const { hold, holdUntil } = nextHold(channel, now, { peak: heard, level });
  const isClipped = heard >= clipDecibels;
  return {
    level,
    hold,
    holdUntil,
    clipUntil: isClipped ? now + holdMilliseconds : channel.clipUntil,
  };
};

export type { MeterTime };
export default stepMeter;
