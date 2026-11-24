import { useEffect } from "react";

const keepSelector = "[data-keeps-selection]";

const isInsideKeeper = (target: EventTarget | null) => {
  return target instanceof Element && target.closest(keepSelector) !== null;
};

// Scrubbing and the selection's own controls are marked as keepers, so only
// a press somewhere else clears the selection.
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
