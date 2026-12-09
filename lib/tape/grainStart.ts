import grainHop from "./grainHop";

type GrainMotion = Readonly<{ start: number; step: number; unit: number }>;

// Where a grain starting this many samples into the block begins reading:
// where the tape has reached by then (start + step × samples), moved by
// the gap it will open over half a grain against the 1× it reads at
// (unit), so its middle, where it's loudest, is heard exactly at the
// tape's position.
const grainStart = (motion: GrainMotion, crossing: number) => {
  const { start, step, unit } = motion;
  return start + step * crossing + (step - unit) * grainHop;
};

export default grainStart;
