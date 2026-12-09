import { useState } from "react";

import type { RefObject } from "react";

import tapeSampleRate from "@/lib/tape/tapeSampleRate";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

import createScrubber from "./createScrubber";
import useTape from "./useTape";

type ScrubSetup = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  mediaId: string;
  stopReverse: () => Promise<boolean>;
  isMuted: boolean;
}>;

type ScrubAudio = Readonly<{
  start: (seconds: number) => void;
  move: (seconds: number) => void;
  end: () => void;
}>;

const toSample = (seconds: number) => Math.round(seconds * tapeSampleRate);
const ignore = () => undefined;
// Nothing shows the scrub tape's time: the playhead follows the pointer.
const noMotion = { run: ignore };

// Dragging the playhead plays the audio under it at the drag's speed and
// direction, backward included, like moving a record by hand (Scrub
// audio, on by default). Playback and a J tape stop first; the playhead
// and picture keep following the pointer itself.
const useScrubAudio = (setup: ScrubSetup): ScrubAudio => {
  const { settings } = usePlaybackSettings();
  const tape = useTape({
    mediaId: setup.mediaId,
    clock: noMotion,
    onStopped: ignore,
    level: setup.isMuted ? 0 : settings.volume,
  });
  const [scrubber] = useState(() => createScrubber(() => tape.current));
  if (!settings.scrubAudio) return { start: ignore, move: ignore, end: ignore };
  return {
    start: (seconds) => {
      setup.mediaRef.current?.pause();
      void setup.stopReverse();
      scrubber.start(toSample(seconds));
    },
    move: (seconds) => scrubber.move(toSample(seconds)),
    end: scrubber.end,
  };
};

export type { ScrubAudio };
export default useScrubAudio;
