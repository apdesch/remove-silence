// The nearest target within the tolerance, or the frame itself.
const snapFrame = (
  frame: number,
  targets: readonly number[],
  tolerance: number,
) => {
  let snapped = frame;
  let bestDistance = tolerance;
  for (const target of targets) {
    const distance = Math.abs(target - frame);
    if (distance > bestDistance) continue;
    snapped = target;
    bestDistance = distance;
  }
  return snapped;
};

export default snapFrame;
