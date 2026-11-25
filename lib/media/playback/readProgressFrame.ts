// The last whole "frame=N" line in a chunk of ffmpeg's -progress output.
// A line cut off at the end of a chunk is skipped, so "frame=32" never
// reads as "frame=3".
const readProgressFrame = (text: string) => {
  const frames = [...text.matchAll(/^frame=(\d+)\r?\n/gm)];
  const last = frames.at(-1)?.[1];
  return last === undefined ? null : Number(last);
};

export default readProgressFrame;
