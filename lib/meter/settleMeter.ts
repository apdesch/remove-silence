import type { MeterChannel } from "./silentChannel";
import type { MeterTime } from "./stepMeter";

import silentChannel from "./silentChannel";
import stepMeter from "./stepMeter";

// When playback stops, the bar hears silence and falls at its usual speed,
// and its peak hold clears at once, riding on the bar; a clip light keeps
// its own time (DESIGN_SPEC §8).
const settleMeter = (channel: MeterChannel, time: MeterTime) => {
  const fallen = stepMeter(channel, silentChannel.level, time);
  return { ...fallen, hold: fallen.level, holdUntil: 0 };
};

export default settleMeter;
