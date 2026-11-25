type FrameLoop = Readonly<{ start: () => void }>;

// Runs onFrame now and then on every animation frame for as long as it
// returns true; starting while running does nothing.
const createFrameLoop = (onFrame: () => boolean): FrameLoop => {
  let isRunning = false;
  const tick = () => {
    isRunning = onFrame();
    if (isRunning) requestAnimationFrame(tick);
  };
  return {
    start: () => {
      if (!isRunning) tick();
    },
  };
};

export default createFrameLoop;
