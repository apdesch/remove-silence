import { useEffect } from "react";

import type { RefObject } from "react";

type MediaRef = RefObject<HTMLMediaElement | null>;

const gestureTypes = ["pointerdown", "keydown"];

// Safari on iPhone loads nothing for a video until a tap or key asks it to
// (its log shows no loadstart at all, and seeks are ignored meanwhile). The
// first tap or key in the page starts the load, before the tap's own seek
// runs, so that seek lands once the video is ready.
const useLoadOnFirstGesture = (mediaRef: MediaRef) => {
  useEffect(() => {
    const options = { capture: true };
    const loadIdle = () => {
      const media = mediaRef.current;
      const isIdle = media?.readyState === HTMLMediaElement.HAVE_NOTHING
        && media.networkState !== HTMLMediaElement.NETWORK_LOADING;
      if (isIdle) media.load();
      gestureTypes.forEach(stop);
    };
    const stop = (type: string) => {
      window.removeEventListener(type, loadIdle, options);
    };
    const listen = (type: string) => {
      window.addEventListener(type, loadIdle, options);
    };
    gestureTypes.forEach(listen);
    return () => gestureTypes.forEach(stop);
  }, [mediaRef]);
};

export default useLoadOnFirstGesture;
