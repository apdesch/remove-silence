// Seconds written so far, from the last whole "out_time_us=N" line in a
// chunk of ffmpeg's -progress output. Audio exports have no frame count,
// so exports measure progress in time. A cut-off last line is skipped.
const readProgressSeconds = (text: string) => {
  const times = [...text.matchAll(/^out_time_us=(\d+)\r?\n/gm)];
  const last = times.at(-1)?.[1];
  return last === undefined ? null : Number(last) / 1_000_000;
};

export default readProgressSeconds;
