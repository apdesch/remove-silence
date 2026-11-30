import grainHop from "./grainHop";

type TapeGrains = Readonly<{
  current: number;
  previous: number;
  age: number;
}>;

// One block on for the normal-pitch grains: the current grain ages, and
// on reaching a hop a new grain starts where the tape's position has
// reached at that sample (start + step × samples), so the grains move at
// the full rate while each still reads the source at 1×. A block is never
// longer than a hop.
const advanceGrains = (
  grains: TapeGrains,
  frames: number,
  motion: Readonly<{ start: number; step: number }>,
): TapeGrains => {
  const age = grains.age + frames;
  if (age < grainHop) return { ...grains, age };
  const crossing = grainHop - grains.age;
  return {
    current: motion.start + motion.step * crossing,
    previous: grains.current,
    age: age - grainHop,
  };
};

export type { TapeGrains };
export default advanceGrains;
