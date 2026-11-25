// The held picture nearest the frame asked for: a long GOP keeps only
// every nth frame, so the clock's frame may fall between two.
const pickKeptFrame = (kept: readonly number[], frame: number) => {
  let nearest: number | null = null;
  for (const candidate of kept) {
    const distance = Math.abs(candidate - frame);
    const best = Math.abs((nearest ?? Infinity) - frame);
    if (distance < best) nearest = candidate;
  }
  return nearest;
};

export default pickKeptFrame;
