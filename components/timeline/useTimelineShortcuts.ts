import type { ActionId } from "@/lib/shortcuts/defaultKeymap";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { RegionEdge } from "@/lib/timeline/trimRegion";
import type { CutEditingState } from "./useCutEditing";
import type { TimelineSelection } from "./useTimelineSelection";

import useShortcuts from "@/components/shortcuts/useShortcuts";

type TimelineShortcuts = Readonly<{
  selection: TimelineSelection;
  cutEditing: CutEditingState;
  onEdit: (action: TimelineAction) => void;
  toggleKeep: () => void;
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

// Moves the selected silence's or clip's edge by a frame (ten with Alt).
const nudgeSelected = (
  shortcuts: TimelineShortcuts,
  nudge: Nudge,
  isLarge: boolean,
) => {
  const frames = nudge.direction * (isLarge ? 10 : 1);
  const { region, cutIndex } = shortcuts.selection;
  const { edge } = nudge;
  if (cutIndex !== null) shortcuts.cutEditing.step(cutIndex, edge, frames);
  if (!region) return;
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
    ["toggleKeep", shortcuts.toggleKeep],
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
