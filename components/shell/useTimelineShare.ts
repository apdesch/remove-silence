import { useEffect, useState } from "react";

import type { RefObject } from "react";

type ShareTargets = {
  mainRef: RefObject<HTMLElement | null>;
  timelineRef: RefObject<HTMLElement | null>;
};

// How much of the workspace's height the timeline takes, in percent, for
// the grip's aria-valuenow; kept here so only the grip re-renders.
const useTimelineShare = ({ mainRef, timelineRef }: ShareTargets) => {
  const [share, setShare] = useState(0);
  useEffect(() => {
    const main = mainRef.current;
    const timeline = timelineRef.current;
    if (!main || !timeline) return;
    const update = () => {
      const total = main.clientHeight;
      if (total > 0) setShare(Math.round(timeline.offsetHeight / total * 100));
    };
    const observer = new ResizeObserver(update);
    observer.observe(main);
    observer.observe(timeline);
    return () => observer.disconnect();
  }, [mainRef, timelineRef]);
  return share;
};

export default useTimelineShare;
