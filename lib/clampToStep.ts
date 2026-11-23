type StepRange = { minimum: number; maximum: number; step: number };

// Rounds to the nearest step from the minimum, then keeps it in range.
// Anything that isn't a finite number falls back to the minimum.
const clampToStep = (value: number, range: StepRange) => {
  const { minimum, maximum, step } = range;
  if (!Number.isFinite(value)) return minimum;
  const stepped = minimum + Math.round((value - minimum) / step) * step;
  const rounded = Number(stepped.toFixed(6));
  return Math.min(Math.max(rounded, minimum), maximum);
};

export type { StepRange };
export default clampToStep;
