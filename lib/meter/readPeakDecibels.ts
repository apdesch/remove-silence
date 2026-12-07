import type { PeakLevel } from "@/lib/waveform/buildPeakPyramid";

// The loudest sample in a run of the finest peaks, in dBFS: negative
// infinity for digital silence, which the meter shows as its floor.
const readPeakDecibels = (level: PeakLevel, from: number, to: number) => {
  let peak = 0;
  const end = Math.min(to, level.maximums.length);
  for (let index = Math.max(0, from); index < end; index += 1) {
    const maximum = level.maximums[index] ?? 0;
    const minimum = level.minimums[index] ?? 0;
    peak = Math.max(peak, maximum, -minimum);
  }
  return 20 * Math.log10(peak);
};

export default readPeakDecibels;
