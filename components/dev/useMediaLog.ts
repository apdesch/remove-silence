import { useEffect, useState } from "react";

// Media events don't bubble, but a capturing listener on the window still
// sees them, so the overlay needs no wiring into the player.
const mediaTypes = [
  "loadstart",
  "loadedmetadata",
  "loadeddata",
  "progress",
  "suspend",
  "stalled",
  "waiting",
  "seeking",
  "seeked",
  "canplay",
  "canplaythrough",
  "playing",
  "pause",
  "error",
];

const lineCount = 10;

const describeBuffered = (media: HTMLMediaElement) => {
  const ranges = Array.from({ length: media.buffered.length }, (_, index) => {
    const start = media.buffered.start(index).toFixed(1);
    return `${start}-${media.buffered.end(index).toFixed(1)}`;
  });
  return ranges.join(",") || "none";
};

const describeEvent = (event: Event, startedAt: number) => {
  const media = event.target;
  if (!(media instanceof HTMLMediaElement)) return null;
  const videos: HTMLMediaElement[] = [...document.querySelectorAll("video")];
  const index = videos.indexOf(media);
  const seconds = ((performance.now() - startedAt) / 1000).toFixed(1);
  const time = media.currentTime.toFixed(2);
  const state = `rs${media.readyState} ns${media.networkState}`;
  const buffered = describeBuffered(media);
  return `${seconds}s v${index} ${event.type} ${state} t${time} ${buffered}`;
};

// Only with pnpm dev:lan --touch-debug: the last media events of every
// video, with its ready state and what it has loaded, so a recording shows
// what Safari was waiting for.
const useMediaLog = () => {
  const [lines, setLines] = useState<readonly string[]>([]);
  useEffect(() => {
    const startedAt = performance.now();
    const listener = (event: Event) => {
      const line = describeEvent(event, startedAt);
      if (!line) return;
      setLines((current) => [line, ...current].slice(0, lineCount));
    };
    const options = { capture: true };
    const listen = (type: string) => {
      window.addEventListener(type, listener, options);
    };
    const unlisten = (type: string) => {
      window.removeEventListener(type, listener, options);
    };
    mediaTypes.forEach(listen);
    return () => mediaTypes.forEach(unlisten);
  }, []);
  return lines;
};

export default useMediaLog;
