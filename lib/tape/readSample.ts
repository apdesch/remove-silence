// A sample between two stored ones, by linear interpolation, so fractional
// rates (scrubbing, 2×, reverse) play smoothly. Past the chunk's end it
// holds the last sample; before its start it rises from silence.
const readSample = (chunk: Float32Array, position: number) => {
  const index = Math.floor(position);
  const fraction = position - index;
  const here = chunk[index] ?? 0;
  const next = chunk[index + 1] ?? here;
  return here + (next - here) * fraction;
};

export default readSample;
