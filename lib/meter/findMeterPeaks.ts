type MeterRead = Readonly<{
  // Where the last read was, or null when the meter starts.
  previousSeconds: number | null;
  seconds: number;
  frameSeconds: number;
  durationSeconds: number;
  peakCount: number;
}>;

type Span = Readonly<{ start: number; end: number }>;

// A longer move is a seek, not playback: it reads the new spot alone.
const longestPlayedSeconds = 0.25;

// The audio heard since the last read, forward or backward.
const playedSpan = ({ previousSeconds, seconds }: MeterRead) => {
  if (previousSeconds === null) return null;
  const moved = Math.abs(seconds - previousSeconds);
  if (moved === 0 || moved > longestPlayedSeconds) return null;
  return {
    start: Math.min(seconds, previousSeconds),
    end: Math.max(seconds, previousSeconds),
  };
};

const frameSpan = ({ seconds, frameSeconds }: MeterRead): Span => ({
  start: seconds - frameSeconds / 2,
  end: seconds + frameSeconds / 2,
});

const toPeak = (seconds: number, read: MeterRead) => {
  const share = seconds / read.durationSeconds;
  return Math.min(Math.max(share * read.peakCount, 0), read.peakCount);
};

const isSeek = ({ previousSeconds, seconds }: MeterRead) => {
  if (previousSeconds === null) return false;
  return Math.abs(seconds - previousSeconds) > longestPlayedSeconds;
};

// Which peaks the meter reads: everything played since the last animation
// frame, so no peak between two frames is missed; still or after a seek,
// the frame under the playhead. A seek also says so, so the meter starts
// over there instead of falling from where it was.
const findMeterPeaks = (read: MeterRead) => {
  if (!(read.durationSeconds > 0)) return { from: 0, to: 0, isSeek: false };
  const span = playedSpan(read) ?? frameSpan(read);
  const from = Math.floor(toPeak(span.start, read));
  const to = Math.ceil(toPeak(span.end, read));
  return { from, to: Math.max(to, from + 1), isSeek: isSeek(read) };
};

export default findMeterPeaks;
