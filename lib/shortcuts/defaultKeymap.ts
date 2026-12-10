type ActionId =
  | "openFile"
  | "openExport"
  | "playPause"
  | "shuttleReverse"
  | "shuttleStop"
  | "shuttleForward"
  | "slowReverse"
  | "slowForward"
  | "stepBack"
  | "stepForward"
  | "secondBack"
  | "secondForward"
  | "goToStart"
  | "goToEnd"
  | "previousSilence"
  | "nextSilence"
  | "toggleSkipPreview"
  | "toggleMute"
  | "deleteMarker"
  | "nudgeStartBack"
  | "nudgeStartForward"
  | "nudgeEndBack"
  | "nudgeEndForward"
  | "splitAtPlayhead"
  | "rippleDelete"
  | "undo"
  | "redo"
  | "zoomIn"
  | "zoomOut"
  | "zoomToFit"
  | "showShortcuts";

const defaultKeymap: Record<ActionId, readonly string[]> = {
  openFile: ["Mod+O"],
  openExport: ["Mod+E"],
  playPause: ["Space"],
  shuttleReverse: ["J"],
  shuttleStop: ["K"],
  shuttleForward: ["L"],
  slowReverse: ["Shift+J"],
  slowForward: ["Shift+L"],
  stepBack: ["ArrowLeft"],
  stepForward: ["ArrowRight"],
  secondBack: ["Shift+ArrowLeft"],
  secondForward: ["Shift+ArrowRight"],
  goToStart: ["Home"],
  goToEnd: ["End"],
  // They stop at every edge; a new name would drop saved shortcuts.
  previousSilence: ["ArrowDown"],
  nextSilence: ["ArrowUp"],
  toggleSkipPreview: ["S"],
  toggleMute: ["M"],
  deleteMarker: ["Delete", "Backspace"],
  nudgeStartBack: ["BracketLeft"],
  nudgeStartForward: ["BracketRight"],
  nudgeEndBack: ["Shift+BracketLeft"],
  nudgeEndForward: ["Shift+BracketRight"],
  splitAtPlayhead: ["B"],
  rippleDelete: ["Shift+Delete"],
  undo: ["Mod+Z"],
  redo: ["Mod+Shift+Z", "Mod+Y"],
  zoomIn: ["Equal"],
  zoomOut: ["Minus"],
  zoomToFit: ["Shift+Z"],
  showShortcuts: ["Shift+Slash"],
};

export type { ActionId };
export default defaultKeymap;
