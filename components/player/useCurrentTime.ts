import {
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import type { RefObject } from "react";

import TapeClockContext from "./tape/TapeClockContext";

type MediaRef = RefObject<HTMLMediaElement | null>;
type TimeSetter = (seconds: number) => void;

// "seeking" too, so the time is current the moment a seek starts (the
// tape's handback included), not only once it lands.
const timeEvents: readonly string[] = [
  "seeking",
  "seeked",
  "timeupdate",
  "loadedmetadata",
];

const useTimeEvents = (mediaRef: MediaRef, setCurrentTime: TimeSetter) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    const readTime = () => setCurrentTime(media.currentTime);
    for (const name of timeEvents) media.addEventListener(name, readTime);
    return () => {
      for (const name of timeEvents) media.removeEventListener(name, readTime);
    };
  }, [mediaRef, setCurrentTime]);
};

// timeupdate fires only a few times a second, so while playing the time is
// read on every animation frame to keep the timecode frame-accurate.
const useFrameClock = (
  mediaRef: MediaRef,
  isPlaying: boolean,
  setCurrentTime: TimeSetter,
) => {
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !isPlaying) return;
    let frameRequest = 0;
    const readEachFrame = () => {
      setCurrentTime(media.currentTime);
      frameRequest = requestAnimationFrame(readEachFrame);
    };
    frameRequest = requestAnimationFrame(readEachFrame);
    return () => cancelAnimationFrame(frameRequest);
  }, [mediaRef, isPlaying, setCurrentTime]);
};

const noSubscription = () => () => undefined;
const noTime = () => null;

// While the tape plays (J), its clock is the time; otherwise the element's.
const useTapeTime = () => {
  const clock = useContext(TapeClockContext);
  const subscribe = clock?.subscribe ?? noSubscription;
  return useSyncExternalStore(subscribe, clock?.read ?? noTime, noTime);
};

const useCurrentTime = (mediaRef: MediaRef, isPlaying: boolean) => {
  const [currentTime, setCurrentTime] = useState(0);
  useTimeEvents(mediaRef, setCurrentTime);
  useFrameClock(mediaRef, isPlaying, setCurrentTime);
  return useTapeTime() ?? currentTime;
};

export default useCurrentTime;
