import type { MeterChannel } from "./silentChannel";

import silentChannel from "./silentChannel";

const isChannelAtRest = (channel: MeterChannel, now: number) => {
  const { level, hold, clipUntil } = channel;
  const isOnFloor = Math.max(level, hold) <= silentChannel.level;
  return isOnFloor && now >= clipUntil;
};

// Whether every bar has fallen to the floor and every clip light is out,
// so the loop can stop until the playhead moves again. Two frames alike
// aren't enough: a browser that blurs its clock against fingerprinting
// (LibreWolf, Tor) gives two frames the same time, and nothing has fallen.
const isMeterAtRest = (channels: readonly MeterChannel[], now: number) => {
  return channels.every((channel) => isChannelAtRest(channel, now));
};

export default isMeterAtRest;
