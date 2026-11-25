import { useState, type RefObject } from "react";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import tapeSampleRate from "@/lib/tape/tapeSampleRate";
import createScrubClock from "./createScrubClock";
import createScrubber from "./createScrubber";
import useTape from "./useTape";

type ScrubSetup = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  mediaId: string;
  stopReverse: () => Promise<boolean>;
}>;
type ScrubAudio = Readonly<{
  start: (seconds: number) => void;
  move: (seconds: number) => void;
  end: () => void;
}>;

const toSample = (seconds: number) => Math.round(seconds * tapeSampleRate);
const ignore = () => undefined;

// Dragging the playhead plays the audio under it at the drag's speed and
// direction, backwards included, like moving a record by hand (Scrub
// audio, on by default). Playback and a J tape stop first; the playhead
// and picture keep following the pointer itself.
const useScrubAudio = (setup: ScrubSetup): ScrubAudio => {
  const { settings } = usePlaybackSettings();
  const [clock] = useState(createScrubClock);
  const tape = useTape({ mediaId: setup.mediaId, clock, onStopped: ignore });
  const [scrubber] = useState(() => createScrubber(() => tape.current, clock));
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
