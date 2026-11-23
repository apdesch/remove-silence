import { useEffect, useState, type RefObject } from "react";

type MediaRef = RefObject<HTMLMediaElement | null>;
type TimeSetter = (seconds: number) => void;

const timeEvents: readonly (keyof HTMLMediaElementEventMap)[] = [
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

const useCurrentTime = (mediaRef: MediaRef, isPlaying: boolean) => {
  const [currentTime, setCurrentTime] = useState(0);
  useTimeEvents(mediaRef, setCurrentTime);
  useFrameClock(mediaRef, isPlaying, setCurrentTime);
  return currentTime;
};

export default useCurrentTime;
