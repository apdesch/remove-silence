import type { TapeGrains } from "./advanceGrains";

// Grains for a tape starting (or landing) at a place: both start there,
// facing the way it will move (forward when it starts still).
const freshGrains = (position: number, rate: number): TapeGrains => {
  const direction = Math.sign(rate) || 1;
  return {
    current: position,
    previous: position,
    age: 0,
    direction,
    previousDirection: direction,
  };
};

export default freshGrains;
