import { useEffect } from "react";

const keepSelector = "[data-keeps-selection]";
// A press on the timeline's scroll area itself, not its content, is on its
// scrollbar.
const scrollbarSelector = "[data-timeline-scroller]";

const isInsideKeeper = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return false;
  const isKeeper = target.closest(keepSelector) !== null;
  return isKeeper || target.matches(scrollbarSelector);
};

// Scrubbing, the clips and silences, and the selection's own controls are
// marked as keepers, so a press anywhere else (a gap included) clears it.
const useClearOnOutsidePress = (isActive: boolean, onClear: () => void) => {
  useEffect(() => {
    if (!isActive) return;
    const handlePress = (event: PointerEvent) => {
      if (!isInsideKeeper(event.target)) onClear();
    };
    document.addEventListener("pointerdown", handlePress);
    return () => document.removeEventListener("pointerdown", handlePress);
  }, [isActive, onClear]);
};

export default useClearOnOutsidePress;
