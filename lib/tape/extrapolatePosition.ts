import tapeSampleRate from "./tapeSampleRate";

type TapeAnchor = Readonly<{ position: number; rate: number; at: number }>;

// Where the tape is now, from its last reported place: the worklet reports
// about 30 times a second, and in between it moves at its rate. Times are
// in milliseconds (performance.now).
const extrapolatePosition = (anchor: TapeAnchor, now: number) => {
  const samples = (anchor.rate * tapeSampleRate * (now - anchor.at)) / 1000;
  return Math.max(anchor.position + samples, 0);
};

export type { TapeAnchor };
export default extrapolatePosition;
