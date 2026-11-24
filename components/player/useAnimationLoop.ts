import { useEffect } from "react";

// Calls onFrame on every animation frame while active, telling it whether
// this is the first frame since it became active.
const useAnimationLoop = (
  isActive: boolean,
  onFrame: (isFirst: boolean) => void,
) => {
  useEffect(() => {
    if (!isActive) return;
    let request = 0;
    let isFirst = true;
    const tick = () => {
      onFrame(isFirst);
      isFirst = false;
      request = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(request);
  }, [isActive, onFrame]);
};

export default useAnimationLoop;
