type Stopped = (position: number) => void;
type PlayState = Readonly<{
  finish: Stopped;
  waitForStop: () => Promise<number>;
  started: () => void;
  isPlaying: () => boolean;
}>;

// Whether the tape plays, and where it stopped: onStopped hears every stop
// (handing playback back), then a waiting caller of stop is answered.
const createPlayState = (onStopped: Stopped): PlayState => {
  let isPlaying = false;
  const waiting: Stopped[] = [];
  const finish = (position: number) => {
    isPlaying = false;
    onStopped(position);
    waiting.shift()?.(position);
  };
  const waitForStop = () => new Promise<number>((resolve) => {
    waiting.push(resolve);
  });
  return {
    finish,
    waitForStop,
    started: () => {
      isPlaying = true;
    },
    isPlaying: () => isPlaying,
  };
};

export type { PlayState };
export default createPlayState;
