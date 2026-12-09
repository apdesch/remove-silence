import { useRef, useState } from "react";

import type { RefObject } from "react";

type VideoRef = RefObject<HTMLVideoElement | null>;

type Players = Readonly<{
  mediaRef: VideoRef;
  standbyRef: VideoRef;
  firstRef: VideoRef;
  secondRef: VideoRef;
  swap: () => void;
}>;

// The player on screen (mediaRef) and the one standing by for the next
// skip. A swap changes which ref mediaRef is, so every effect that depends
// on it (volume, speed, the clock) moves to the new player by itself.
const useTwoPlayers = (): Players => {
  const firstRef = useRef<HTMLVideoElement>(null);
  const secondRef = useRef<HTMLVideoElement>(null);
  const [isSecond, setIsSecond] = useState(false);
  return {
    mediaRef: isSecond ? secondRef : firstRef,
    standbyRef: isSecond ? firstRef : secondRef,
    firstRef,
    secondRef,
    swap: () => setIsSecond((wasSecond) => !wasSecond),
  };
};

export type { Players };
export default useTwoPlayers;
