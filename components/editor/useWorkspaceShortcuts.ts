import type { RefObject } from "react";
import type {
  ReversePlayback,
} from "@/components/player/tape/useReversePlayback";
import type { Playback } from "@/components/player/usePlayback";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import useShortcuts from "@/components/shortcuts/useShortcuts";
import type { FrameRange } from "@/lib/detect/toFrameRegions";
import type { ActionId } from "@/lib/shortcuts/defaultKeymap";
import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";
import findSilenceStep from "@/lib/timeline/findSilenceStep";

type WorkspaceShortcuts = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  playback: Playback;
  reversePlayback: ReversePlayback;
  rate: FrameRate;
  totalFrames: number;
  silences: readonly FrameRange[];
  isCut: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onRippleDelete: () => void;
}>;
type Actions = ReadonlyMap<ActionId, () => void>;

const createSeeks = (shortcuts: WorkspaceShortcuts) => {
  const { mediaRef, rate, playback, silences } = shortcuts;
  const seekToFrame = (frame: number | null) => {
    if (frame !== null) playback.seekTo(frameMiddleSeconds(frame, rate));
  };
  const step = () => {
    const now = frameAtSeconds(mediaRef.current?.currentTime ?? 0, rate);
    return findSilenceStep(silences, now);
  };
  return { seekToFrame, step };
};

// J plays backwards on the tape; K, L and Space stop it first, handing
// playback back to the media element at the frame it stopped in.
const createShuttle = (shortcuts: WorkspaceShortcuts) => {
  const { mediaRef, playback, reversePlayback } = shortcuts;
  const { reverse, stopReverse } = reversePlayback;
  const play = () => void mediaRef.current?.play().catch(() => null);
  return {
    reverse,
    stop: () => {
      mediaRef.current?.pause();
      void stopReverse();
    },
    forward: () => void stopReverse().then(play),
    playPause: () => void stopReverse().then((wasReversing) => {
      if (!wasReversing) playback.togglePlay();
    }),
  };
};

const createPlaybackActions = (shortcuts: WorkspaceShortcuts): Actions => {
  const { playback, rate, totalFrames } = shortcuts;
  const { seekToFrame, step } = createSeeks(shortcuts);
  const shuttle = createShuttle(shortcuts);
  const second = Math.round(toFramesPerSecond(rate));
  return new Map([
    ["playPause", shuttle.playPause],
    ["shuttleReverse", shuttle.reverse],
    ["shuttleStop", shuttle.stop],
    ["shuttleForward", shuttle.forward],
    ["stepBack", () => playback.stepFrames(-1)],
    ["stepForward", () => playback.stepFrames(1)],
    ["secondBack", () => playback.stepFrames(-second)],
    ["secondForward", () => playback.stepFrames(second)],
    ["goToStart", () => seekToFrame(0)],
    ["goToEnd", () => seekToFrame(totalFrames - 1)],
    ["previousSilence", () => seekToFrame(step().previous)],
    ["nextSilence", () => seekToFrame(step().next)],
  ]);
};

// The page's one file picker: Open another file while a file is open.
const openFilePicker = () => {
  const picker = document.querySelector("input[type=file]");
  if (picker instanceof HTMLInputElement) picker.click();
};

const createEditActions = (
  shortcuts: WorkspaceShortcuts,
  toggleSkip: () => void,
): Actions => new Map([
  ["openFile", openFilePicker],
  ["toggleSkipPreview", toggleSkip],
  ["undo", shortcuts.onUndo],
  ["redo", shortcuts.onRedo],
  ["rippleDelete", shortcuts.onRippleDelete],
]);

// Playback and edit keys for the open file. Timeline keys (keep, delete,
// nudges, zoom) are the timeline's own (useTimelineShortcuts).
const useWorkspaceShortcuts = (shortcuts: WorkspaceShortcuts) => {
  const { settings, saveSettings } = usePlaybackSettings();
  const toggleSkip = () => {
    if (shortcuts.isCut) return;
    saveSettings({ ...settings, skipSilences: !settings.skipSilences });
  };
  const playbackActions = createPlaybackActions(shortcuts);
  const editActions = createEditActions(shortcuts, toggleSkip);
  useShortcuts(({ action }) => {
    const run = playbackActions.get(action) ?? editActions.get(action);
    run?.();
    return run !== undefined;
  });
};

export default useWorkspaceShortcuts;
