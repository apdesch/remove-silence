import type { ActionId } from "./defaultKeymap";

type ShortcutGroup = "File" | "Playback" | "Regions" | "Edit" | "View" | "Help";
type ShortcutInfo = Readonly<{ action: ActionId; name: string }>;
type ShortcutSection = Readonly<{
  group: ShortcutGroup;
  shortcuts: readonly ShortcutInfo[];
}>;

// Every reassignable action, named and grouped as in DESIGN_SPEC §11, in
// the order the shortcut editor lists them.
const shortcutCatalog: readonly ShortcutSection[] = [
  {
    group: "File",
    shortcuts: [
      { action: "openFile", name: "Open file" },
      { action: "openExport", name: "Open the export menu" },
    ],
  },
  {
    group: "Playback",
    shortcuts: [
      { action: "playPause", name: "Play / pause" },
      { action: "shuttleReverse", name: "Shuttle reverse" },
      { action: "shuttleStop", name: "Stop" },
      { action: "shuttleForward", name: "Shuttle forward" },
      { action: "slowReverse", name: "Slow reverse (0.5×)" },
      { action: "slowForward", name: "Slow forward (0.5×)" },
      { action: "stepBack", name: "Step 1 frame back" },
      { action: "stepForward", name: "Step 1 frame forward" },
      { action: "secondBack", name: "Step 1 second back" },
      { action: "secondForward", name: "Step 1 second forward" },
      { action: "goToStart", name: "Go to start" },
      { action: "goToEnd", name: "Go to end" },
      { action: "previousSilence", name: "Previous silence" },
      { action: "nextSilence", name: "Next silence" },
      { action: "toggleSkipPreview", name: "Skip silences" },
      { action: "toggleMute", name: "Mute / unmute" },
    ],
  },
  {
    group: "Regions",
    shortcuts: [
      { action: "toggleKeep", name: "Toggle keep / remove" },
      { action: "deleteMarker", name: "Delete marker" },
      { action: "nudgeStartBack", name: "Nudge start back" },
      { action: "nudgeStartForward", name: "Nudge start forward" },
      { action: "nudgeEndBack", name: "Nudge end back" },
      { action: "nudgeEndForward", name: "Nudge end forward" },
    ],
  },
  {
    group: "Edit",
    shortcuts: [
      { action: "splitAtPlayhead", name: "Split clip" },
      { action: "rippleDelete", name: "Ripple delete" },
      { action: "undo", name: "Undo" },
      { action: "redo", name: "Redo" },
    ],
  },
  {
    group: "View",
    shortcuts: [
      { action: "zoomIn", name: "Zoom in" },
      { action: "zoomOut", name: "Zoom out" },
      { action: "zoomToFit", name: "Zoom to fit" },
    ],
  },
  {
    group: "Help",
    shortcuts: [{ action: "showShortcuts", name: "Keyboard shortcuts" }],
  },
];

export type { ShortcutSection };
export default shortcutCatalog;
