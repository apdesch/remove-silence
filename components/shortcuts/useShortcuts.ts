import { useEffect } from "react";
import comboFromPress from "@/lib/shortcuts/comboFromPress";
import detectPlatform from "@/lib/shortcuts/detectPlatform";
import findAction, { type FoundAction } from "@/lib/shortcuts/findAction";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";
import isTypingTarget from "./isTypingTarget";

// Returns whether the action was handled; unhandled keys keep their
// browser behaviour.
type ActionHandler = (found: FoundAction) => boolean;

const readAction = (event: KeyboardEvent) => {
  const combo = comboFromPress(event);
  if (!combo || event.defaultPrevented || isTypingTarget(event)) return null;
  const keymap = resolveKeymap(null, detectPlatform(navigator.userAgent));
  return findAction(keymap, combo);
};

// App-wide keys from the shortcut table (DESIGN_SPEC §11). Several parts of
// the app can listen; each handles only the actions it owns.
const useShortcuts = (onAction: ActionHandler) => {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const found = readAction(event);
      if (found && onAction(found)) event.preventDefault();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onAction]);
};

export default useShortcuts;
