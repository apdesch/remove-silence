import grainHop from "./grainHop";
import grainStart from "./grainStart";

// Each grain keeps the direction it started in (1 or −1), so a scrub that
// turns around starts new grains the other way while the old ones fade,
// instead of flipping them mid-grain, which clicks.
type TapeGrains = Readonly<{
  current: number;
  previous: number;
  age: number;
  direction: number;
  previousDirection: number;
}>;

// Where the tape is this block: its start, its step per output sample,
// and one source sample per output sample (1× at this device's rate).
type GrainMotion = Readonly<{ start: number; step: number; oneX: number }>;

// One block on for the normal-pitch grains: the current grain ages, and
// on reaching a hop a new grain starts (grainStart) in the tape's
// direction, or the last one's while the tape stands still. The grains
// move at the full rate while each still reads the source at 1×. A block
// is never longer than a hop.
const advanceGrains = (
  grains: TapeGrains,
  frames: number,
  motion: GrainMotion,
): TapeGrains => {
  const age = grains.age + frames;
  if (age < grainHop) return { ...grains, age };
  const crossing = grainHop - grains.age;
  const direction = Math.sign(motion.step) || grains.direction;
  const unit = direction * motion.oneX;
  return {
    current: grainStart({ ...motion, unit }, crossing),
    previous: grains.current,
    age: age - grainHop,
    direction,
    previousDirection: grains.direction,
  };
};

export type { TapeGrains };
export default advanceGrains;
