type Stopped = (position: number) => void;

type PlayState = Readonly<{
  finish: Stopped;
  waitForStop: () => Promise<number>;
  moving: (rate: number) => void;
  rate: () => number | null;
}>;

// The tape's rate (null when stopped; 0 is a scrub holding still), and
// where it stopped: onStopped hears every stop (handing playback back),
// then a waiting caller is answered.
const createPlayState = (onStopped: Stopped): PlayState => {
  let rate: number | null = null;
  const waiting: Stopped[] = [];
  const finish = (position: number) => {
    rate = null;
    onStopped(position);
    waiting.shift()?.(position);
  };
  const waitForStop = () => new Promise<number>((resolve) => {
    waiting.push(resolve);
  });
  return {
    finish,
    waitForStop,
    moving: (next) => {
      rate = next;
    },
    rate: () => rate,
  };
};

export type { PlayState };
export default createPlayState;
