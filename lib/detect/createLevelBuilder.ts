import createFloatList from "@/lib/analysis/createFloatList";

import defaultWindowSeconds from "./defaultWindowSeconds";

// The level that stands in for digital silence, so log10(0) never shows.
const silenceFloorDb = -120;

const toDecibels = (rms: number) => {
  if (rms <= 0) return silenceFloorDb;
  return Math.max(20 * Math.log10(rms), silenceFloorDb);
};

// Each window's level in decibels, from its samples' RMS. Samples arrive in
// chunks; each window's sum is added up in the same order either way, so
// the levels match the whole buffer's exactly.
const createLevelBuilder = (
  sampleRate: number,
  windowSeconds = defaultWindowSeconds,
) => {
  const windowSize = Math.round(sampleRate * windowSeconds);
  const isValidSize = Number.isFinite(windowSize) && windowSize >= 1;
  const levels = createFloatList();
  let [sum, count] = [0, 0];
  const close = () => {
    levels.push(toDecibels(Math.sqrt(sum / count)));
    [sum, count] = [0, 0];
  };
  const push = (samples: Float32Array) => {
    if (!isValidSize) return;
    for (const sample of samples) {
      sum += sample * sample;
      count += 1;
      if (count === windowSize) close();
    }
  };
  const finish = () => {
    if (count > 0) close();
    return levels.toArray();
  };
  return { push, finish };
};

export default createLevelBuilder;
