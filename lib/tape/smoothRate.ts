const timeConstantSeconds = 0.03;

// Moves the rate towards the target with a 30 ms time constant, so jerky
// pointer moves don't become zipper noise. Exponential, so the result is
// the same however the time is split into blocks.
const smoothRate = (current: number, target: number, seconds: number) => {
  const amount = 1 - Math.exp(-seconds / timeConstantSeconds);
  return current + (target - current) * amount;
};

export default smoothRate;
