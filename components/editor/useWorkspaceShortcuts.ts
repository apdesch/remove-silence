import type { RefObject } from "react";
import type { ActionId } from "@/lib/shortcuts/defaultKeymap";
import type { FrameRate } from "@/lib/timecode/isValidFrameRate";
import type {
  ReversePlayback,
} from "@/components/player/tape/useReversePlayback";
import type { Playback } from "@/components/player/usePlayback";

import frameAtSeconds from "@/lib/timecode/frameAtSeconds";
import frameMiddleSeconds from "@/lib/timecode/frameMiddleSeconds";
import toFramesPerSecond from "@/lib/timecode/toFramesPerSecond";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import useShortcuts from "@/components/shortcuts/useShortcuts";

import createShuttle from "./createShuttle";

type WorkspaceShortcuts = Readonly<{
  mediaRef: RefObject<HTMLMediaElement | null>;
  playback: Playback;
  reversePlayback: ReversePlayback;
  rate: FrameRate;
  totalFrames: number;
  edges: readonly number[];
  onUndo: () => void;
  onRedo: () => void;
  onToggleMute: () => void;
  // From Settings; filled in here, so callers leave it out.
  isTapePitch?: boolean;
  speed?: number;
}>;

type Actions = ReadonlyMap<ActionId, () => void>;

const createSeeks = (shortcuts: WorkspaceShortcuts) => {
  const { mediaRef, rate, playback, edges, totalFrames } = shortcuts;
  // The file's end is an edge too: a seek there lands on it, as a drag to
  // the end does (the seek itself keeps off the end when Loop is on).
  const seekToFrame = (frame: number | undefined) => {
    if (frame === undefined) return;
    const shown = Math.min(frame, totalFrames);
    playback.seekTo(frameMiddleSeconds(shown, rate));
  };
  const readFrame = () => {
    return frameAtSeconds(mediaRef.current?.currentTime ?? 0, rate);
  };
  const seekBack = () => {
    const now = readFrame();
    seekToFrame(edges.findLast((edge) => edge < now));
  };
  const seekAhead = () => {
    const now = readFrame();
    seekToFrame(edges.find((edge) => edge > now));
  };
  return { seekToFrame, seekBack, seekAhead };
};

type ActionEntry = [ActionId, () => void];

const createShuttleActions = (
  shortcuts: WorkspaceShortcuts,
): ActionEntry[] => {
  const shuttle = createShuttle(shortcuts);
  return [
    ["playPause", shuttle.playPause],
    ["shuttleReverse", shuttle.reverse],
    ["shuttleStop", shuttle.stop],
    ["shuttleForward", shuttle.forward],
    ["slowReverse", shuttle.slowReverse],
    ["slowForward", shuttle.slowForward],
  ];
};

const createPlaybackActions = (shortcuts: WorkspaceShortcuts): Actions => {
  const { playback, rate, totalFrames } = shortcuts;
  const { seekToFrame, seekBack, seekAhead } = createSeeks(shortcuts);
  const second = Math.round(toFramesPerSecond(rate));
  return new Map([
    ...createShuttleActions(shortcuts),
    ["stepBack", () => playback.stepFrames(-1)],
    ["stepForward", () => playback.stepFrames(1)],
    ["secondBack", () => playback.stepFrames(-second)],
    ["secondForward", () => playback.stepFrames(second)],
    ["goToStart", () => seekToFrame(0)],
    ["goToEnd", () => seekToFrame(totalFrames - 1)],
    ["previousSilence", seekBack],
    ["nextSilence", seekAhead],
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
  ["toggleMute", shortcuts.onToggleMute],
]);

// Playback and edit keys for the open file. Timeline keys (delete, split,
// nudges, zoom) are the timeline's own (useTimelineShortcuts).
const useWorkspaceShortcuts = (shortcuts: WorkspaceShortcuts) => {
  const { settings, saveSettings } = usePlaybackSettings();
  const toggleSkip = () => {
    saveSettings({ ...settings, skipSilences: !settings.skipSilences });
  };
  const playbackActions = createPlaybackActions({
    ...shortcuts,
    isTapePitch: settings.tapePitch,
    speed: settings.speed,
  });
  const editActions = createEditActions(shortcuts, toggleSkip);
  useShortcuts(({ action }) => {
    const run = playbackActions.get(action) ?? editActions.get(action);
    run?.();
    return run !== undefined;
  });
};

export default useWorkspaceShortcuts;
