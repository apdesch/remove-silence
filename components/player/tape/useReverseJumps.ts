import { useEffect } from "react";

import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { PlayedRanges } from "@/lib/timeline/findPlayedRanges";
import type { ReverseAction } from "@/lib/timeline/findReverseAction";
import type { Tape } from "./createTape";
import type { TapeClock } from "./createTapeClock";

import sampleAtFrameMiddle from "@/lib/tape/sampleAtFrameMiddle";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import findReverseAction from "@/lib/timeline/findReverseAction";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

type ReverseJumps = Readonly<{
  clock: TapeClock;
  tape: RefObject<Tape | null>;
  jumps: PlayedRanges;
  rate: FrameRate;
}>;

type ReverseRules = Readonly<{
  clock: TapeClock;
  tape: RefObject<Tape | null>;
  jumps: PlayedRanges;
  rate: FrameRate;
  isLooping: boolean;
}>;

// A jump while the tape sounds fades out and back in (the worklet queues
// it), at the speed J has reached.
const perform = (tape: Tape, action: ReverseAction, rate: FrameRate) => {
  if (action.type === "mute") return tape.setMuted(action.isMuted);
  if (action.type === "stop") return void tape.stop();
  if (action.type !== "jump") return;
  void tape.play(sampleAtFrameMiddle(action.frame, rate), tape.rate());
};

// Null unless the tape is playing backward.
const readAction = (setup: ReverseRules) => {
  const seconds = setup.clock.read();
  const tape = setup.tape.current;
  if (seconds === null || !tape || tape.rate() >= 0) return null;
  const frame = frameAtSeconds(seconds, setup.rate);
  const action = findReverseAction(setup.jumps, frame, setup.isLooping);
  return { tape, action };
};

// Reverse playback skips what forward playback skips: checked each time
// the tape clock moves while J plays, acting only when the action changes.
const useReverseJumps = (setup: ReverseJumps) => {
  const { clock, tape, jumps, rate } = setup;
  const isLooping = usePlaybackSettings().settings.loop;
  useEffect(() => {
    const current = {
      clock,
      tape,
      jumps,
      rate,
      isLooping,
    };
    let last = "";
    return clock.subscribe(() => {
      const found = readAction(current);
      const key = found ? JSON.stringify(found.action) : "";
      if (found && key !== last) perform(found.tape, found.action, rate);
      last = key;
    });
  }, [clock, tape, jumps, rate, isLooping]);
};

export default useReverseJumps;
