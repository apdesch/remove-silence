import { useEffect } from "react";

// Calls onFrame on every animation frame while active.
const useAnimationLoop = (isActive: boolean, onFrame: () => void) => {
  useEffect(() => {
    if (!isActive) return;
    let request = 0;
    const tick = () => {
      onFrame();
      request = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(request);
  }, [isActive, onFrame]);
};

export default useAnimationLoop;
