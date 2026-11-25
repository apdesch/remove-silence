import type { Playback } from "@/components/player/usePlayback";

// Seeking or stepping while J plays stops the tape first, so it can't
// carry on from where it was; the seek lands after the tape's handback.
const withTapeStops = (
  playback: Playback,
  stopReverse: () => Promise<boolean>,
): Playback => ({
  ...playback,
  seekTo: (seconds) => {
    void stopReverse().then(() => playback.seekTo(seconds));
  },
  stepFrames: (count) => {
    void stopReverse().then(() => playback.stepFrames(count));
  },
});

export default withTapeStops;
