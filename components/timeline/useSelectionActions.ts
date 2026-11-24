import type { KeyboardEvent } from "react";
import type { TimelineAction } from "@/lib/timeline/timelineReducer";
import type { TimelineSelection } from "./useTimelineSelection";

type SelectionActions = {
  toggleKeep: () => void;
  deleteSelected: () => void;
  handleKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
};

const createDelete = (
  selection: TimelineSelection,
  onEdit: (action: TimelineAction) => void,
) => {
  return () => {
    const { region, clip, cutIndex } = selection;
    if (region) onEdit({ type: "deleteRegion", id: region.id });
    if (clip) onEdit({ type: "removeClip", ...clip });
    if (cutIndex !== null) onEdit({ type: "removeCut", index: cutIndex });
    selection.select(null);
  };
};

// Keep and Delete for whatever is selected, and the timeline's own keys
// while it has focus (the app-wide shortcut handler comes later): Delete or
// Backspace, T for keep, Esc to clear.
const useSelectionActions = (
  selection: TimelineSelection,
  onEdit: (action: TimelineAction) => void,
): SelectionActions => {
  const { region } = selection;
  const toggleKeep = () => {
    if (region) onEdit({ type: "toggleKeep", id: region.id });
  };
  const deleteSelected = createDelete(selection, onEdit);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isDelete = event.key === "Delete" || event.key === "Backspace";
    if (event.key === "Escape") return selection.select(null);
    if (isDelete && !selection.isEmpty) return deleteSelected();
    if (event.key.toLowerCase() === "t") toggleKeep();
  };
  return { toggleKeep, deleteSelected, handleKeyDown };
};

export default useSelectionActions;
