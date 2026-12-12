import type { ActionId } from "@/lib/shortcuts/defaultKeymap";
import type { Region } from "@/lib/timeline/createTimelineDocument";
import type { TrimSoundAction } from "@/lib/timeline/edits/trimSound";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { RegionEdge } from "@/lib/timeline/trimRegion";
import type { TimelineSelection } from "./useTimelineSelection";

import findSoundTrimSelection from "@/lib/timeline/findSoundTrimSelection";

import useShortcuts from "@/components/shortcuts/useShortcuts";

type TimelineShortcuts = Readonly<{
  selection: TimelineSelection;
  regions: readonly Region[];
  totalFrames: number;
  onEdit: (action: TimelineAction) => void;
  deleteSelected: () => void;
  split: () => void;
  zoom: Readonly<{
    zoomIn: () => void;
    zoomOut: () => void;
    zoomToFit: () => void;
  }>;
}>;

type Nudge = Readonly<{ edge: RegionEdge; direction: number }>;

const nudges = new Map<ActionId, Nudge>([
  ["nudgeStartBack", { edge: "start", direction: -1 }],
  ["nudgeStartForward", { edge: "start", direction: 1 }],
  ["nudgeEndBack", { edge: "end", direction: -1 }],
  ["nudgeEndForward", { edge: "end", direction: 1 }],
]);

// A sound's edge moves the silence beside it; the selection follows.
const nudgeSound = (
  shortcuts: TimelineShortcuts,
  edge: RegionEdge,
  frames: number,
) => {
  const { sound } = shortcuts.selection;
  if (!sound) return;
  const action: TrimSoundAction = {
    type: "trimSound",
    ...sound,
    edge,
    frame: sound[edge] + frames,
  };
  shortcuts.onEdit(action);
  const { regions, totalFrames } = shortcuts;
  const picked = findSoundTrimSelection(regions, action, totalFrames);
  if (picked) shortcuts.selection.select(picked);
};

// Moves the selected silence's or sound's edge by a frame (ten with Alt).
const nudgeSelected = (
  shortcuts: TimelineShortcuts,
  nudge: Nudge,
  isLarge: boolean,
) => {
  const frames = nudge.direction * (isLarge ? 10 : 1);
  const { region } = shortcuts.selection;
  const { edge } = nudge;
  if (!region) {
    nudgeSound(shortcuts, edge, frames);
    return;
  }
  shortcuts.onEdit({
    type: "trimRegion",
    id: region.id,
    edge,
    frame: region[edge] + frames,
  });
};

// The timeline's keys from the shortcut table: keep, delete, split, nudges
// and zoom. They work wherever focus is, unless it's in a field.
const useTimelineShortcuts = (shortcuts: TimelineShortcuts) => {
  const { zoom } = shortcuts;
  const actions = new Map<ActionId, () => void>([
    ["deleteMarker", shortcuts.deleteSelected],
    ["splitAtPlayhead", shortcuts.split],
    ["zoomIn", zoom.zoomIn],
    ["zoomOut", zoom.zoomOut],
    ["zoomToFit", zoom.zoomToFit],
  ]);
  useShortcuts(({ action, isLarge }) => {
    const nudge = nudges.get(action);
    if (nudge) nudgeSelected(shortcuts, nudge, isLarge);
    const run = actions.get(action);
    run?.();
    return Boolean(nudge || run);
  });
};

export default useTimelineShortcuts;
