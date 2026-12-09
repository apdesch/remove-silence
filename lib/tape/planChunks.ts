type TapeAt = Readonly<{
  position: number;
  direction: number;
  totalSamples: number;
  held: readonly number[];
}>;

type Chunk = Readonly<{ index: number; start: number; end: number }>;
type ChunkPlan = Readonly<{ fetch: readonly Chunk[]; drop: readonly number[] }>;

const chunkSamples = 96_000;
const aheadCount = 3;
const maxHeld = 10;

// The chunks the tape needs, most urgent first: the one it's in, then up to
// three ahead in the playing direction, then one behind. Stopped, it keeps
// one each side.
const wantedOffsets = (direction: number) => {
  const step = direction < 0 ? -1 : 1;
  const ahead = direction === 0 ? 1 : aheadCount;
  const offsets = [0];
  for (let count = 1; count <= ahead; count += 1) offsets.push(count * step);
  offsets.push(-step);
  return offsets;
};

const wantedChunks = (tape: TapeAt) => {
  const current = Math.floor(tape.position / chunkSamples);
  const last = Math.ceil(tape.totalSamples / chunkSamples) - 1;
  const indexes = wantedOffsets(tape.direction).map((offset) => {
    return current + offset;
  });
  return indexes.filter((index) => index >= 0 && index <= last);
};

const toChunk = (index: number, totalSamples: number): Chunk => {
  const start = index * chunkSamples;
  return { index, start, end: Math.min(start + chunkSamples, totalSamples) };
};

// Held chunks it no longer wants are dropped farthest first, only as many
// as it takes to stay within ten.
const findDrops = (
  tape: TapeAt,
  wanted: readonly number[],
  fetching: number,
) => {
  const current = Math.floor(tape.position / chunkSamples);
  const spare = tape.held.filter((index) => !wanted.includes(index));
  const farthestFirst = spare.toSorted((left, right) => {
    return Math.abs(right - current) - Math.abs(left - current);
  });
  const excess = tape.held.length + fetching - maxHeld;
  return farthestFirst.slice(0, Math.max(excess, 0));
};

// Held chunks come in, and drops go out, as their first samples: that's
// how the worklet keys them. Planning counts chunks by index.
const planChunks = (tape: TapeAt): ChunkPlan => {
  const wanted = wantedChunks(tape);
  const held = tape.held.map((start) => Math.floor(start / chunkSamples));
  const missing = wanted.filter((index) => !held.includes(index));
  const drops = findDrops({ ...tape, held }, wanted, missing.length);
  return {
    fetch: missing.map((index) => toChunk(index, tape.totalSamples)),
    drop: drops.map((index) => index * chunkSamples),
  };
};

export type { Chunk };
export default planChunks;
