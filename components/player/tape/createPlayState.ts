type Stopped = (position: number) => void;
type PlayState = Readonly<{
  finish: Stopped;
  waitForStop: () => Promise<number>;
  moving: (rate: number) => void;
  rate: () => number;
}>;

// The tape's rate (0 when still), and where it stopped: onStopped hears
// every stop (handing playback back), then a waiting caller is answered.
const createPlayState = (onStopped: Stopped): PlayState => {
  let rate = 0;
  const waiting: Stopped[] = [];
  const finish = (position: number) => {
    rate = 0;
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
