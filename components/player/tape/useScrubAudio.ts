import { useRef, useState } from "react";

import type { RefObject } from "react";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type { ScrubPoint, Seek } from "./createScrubber";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

import createScrubber from "./createScrubber";
import useStepSound from "./useStepSound";
import useTape from "./useTape";

type ScrubSetup = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  mediaId: string;
  rate: FrameRate;
  hasVideo: boolean;
  stopReverse: () => Promise<boolean>;
  isMuted: boolean;
}>;

type ScrubAudio = Readonly<{
  // seek moves the playhead to the pointer.
  start: (point: ScrubPoint, seek: Seek) => void;
  move: (point: ScrubPoint) => void;
  end: () => void;
  // Whether a drag is held, with or without its sound, for the meter.
  isScrubbing: () => boolean;
  // Plays the frame a step landed on.
  step: (frame: number) => void;
  // Whether a step just sounded, for the meter.
  isStepping: () => boolean;
}>;

const ignore = () => undefined;

// Nothing shows the scrub tape's time: the playhead follows the pointer.
const noMotion = { run: ignore };

// Scrubbing with no sound: the playhead follows the pointer, and the
// meter learns whether a drag is held.
const useHeldScrub = (): ScrubAudio => {
  const held = useRef(false);
  const seekTo = useRef<Seek>(ignore);
  return {
    start: (point, seek) => {
      held.current = true;
      seekTo.current = seek;
      seek(point.seconds);
    },
    move: (point) => seekTo.current(point.seconds),
    end: () => {
      held.current = false;
    },
    isScrubbing: () => held.current,
    step: ignore,
    isStepping: () => false,
  };
};

// Dragging the playhead plays the audio under it at the drag's speed and
// direction, at normal pitch (Scrub audio, on by default; DECISIONS
// #129), and a frame step plays its frame. Playback and a J tape stop
// first.
const useScrubAudio = (setup: ScrubSetup): ScrubAudio => {
  const { settings } = usePlaybackSettings();
  const tape = useTape({
    mediaId: setup.mediaId,
    clock: noMotion,
    onStopped: ignore,
    level: setup.isMuted ? 0 : settings.volume,
    isTapePitch: settings.tapePitch,
  });
  const [scrubber] = useState(() => createScrubber(() => tape.current));
  const held = useHeldScrub();
  const stepSound = useStepSound(tape, setup);
  if (!settings.scrubAudio) return held;
  return {
    ...held,
    ...stepSound,
    start: (point, seek) => {
      stepSound.forget();
      held.start(point, ignore);
      setup.mediaRef.current?.pause();
      void setup.stopReverse();
      scrubber.start(point, seek);
    },
    move: scrubber.move,
    end: () => {
      held.end();
      scrubber.end();
    },
  };
};

export type { ScrubAudio };
export default useScrubAudio;
