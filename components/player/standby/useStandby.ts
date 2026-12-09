import { useEffect, useState } from "react";

import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";
import type { Players } from "./useTwoPlayers";

import findNextCut from "@/lib/skip/findNextCut";

import createStandby from "./createStandby";

type StandbyPlayback = Readonly<{
  players: Players;
  isPlaying: boolean;
  jumps: PlayedRanges;
  rate: FrameRate;
}>;

// Returns the check for one frame of playback: true when the standby
// player is taking care of the skip, so nothing should seek.
const useStandby = (playback: StandbyPlayback) => {
  const { players, isPlaying, jumps, rate } = playback;
  const { standbyRef, swap } = players;
  const [standby] = useState(createStandby);
  const isJumping = isPlaying && jumps?.mode === "jump";
  // After a swap, or when skipping stops, the player off screen stops too.
  useEffect(() => {
    standbyRef.current?.pause();
  }, [standbyRef, isJumping]);
  return (active: HTMLMediaElement, frame: number) => {
    const element = standbyRef.current;
    if (!element || !jumps || !isJumping) return false;
    // Hidden tabs check too seldom to hand over on time.
    if (document.hidden) {
      element.pause();
      return false;
    }
    const cut = findNextCut(jumps.ranges, frame, rate);
    const turn = {
      active,
      standby: element,
      cut,
      onSwap: swap,
    };
    return standby.tick(turn);
  };
};

export default useStandby;
