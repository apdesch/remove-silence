import type { PlayedRanges } from "./findPlayedRanges";

import findReverseJump from "./findReverseJump";

type ReverseAction =
  | Readonly<{ type: "stay" }>
  | Readonly<{ type: "jump"; frame: number }>
  | Readonly<{ type: "stop" }>
  | Readonly<{ type: "mute"; isMuted: boolean }>;

const stay: ReverseAction = { type: "stay" };

// What reverse playback does at a frame, mirroring forward playback: with
// gaps left it mutes outside the clips; otherwise removed material jumps
// to the last frame of the range before, and reaching the start stops
// (or with Loop, starts again from the end).
const findReverseAction = (
  jumps: PlayedRanges,
  frame: number,
  isLooping: boolean,
): ReverseAction => {
  if (!jumps) return stay;
  const target = findReverseJump(jumps.ranges, frame);
  if (jumps.mode === "mute") return { type: "mute", isMuted: target !== null };
  if (target === null) return stay;
  if (target !== "start") return { type: "jump", frame: target - 1 };
  const last = jumps.ranges.at(-1);
  if (!isLooping || !last) return { type: "stop" };
  return { type: "jump", frame: last.end - 1 };
};

export type { ReverseAction };
export default findReverseAction;
