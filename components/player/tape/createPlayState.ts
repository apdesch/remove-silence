type Stopped = (position: number) => void;
type PlayState = Readonly<{
  finish: Stopped;
  waitForStop: () => Promise<number>;
  started: () => void;
  isPlaying: () => boolean;
}>;

// Whether the tape plays, and who hears where it stopped: the caller of
// stop when one is waiting, otherwise onStopped (it ran off the file).
const createPlayState = (onStopped: Stopped): PlayState => {
  let isPlaying = false;
  const waiting: Stopped[] = [];
  const finish = (position: number) => {
    isPlaying = false;
    const done = waiting.shift() ?? onStopped;
    done(position);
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
