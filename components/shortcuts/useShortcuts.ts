import { useEffect } from "react";
import comboFromPress from "@/lib/shortcuts/comboFromPress";
import findAction, { type FoundAction } from "@/lib/shortcuts/findAction";
import isTypingTarget from "./isTypingTarget";
import readKeymap from "./readKeymap";

// Returns whether the action was handled; unhandled keys keep their
// browser behaviour.
type ActionHandler = (found: FoundAction) => boolean;

// While the shortcut editor is open it owns the keyboard, so pressing a key
// never triggers an action behind it.
const isEditorOpen = () => {
  return document.querySelector("[data-shortcut-editor]") !== null;
};

const readAction = (event: KeyboardEvent) => {
  const combo = comboFromPress(event);
  if (!combo || event.defaultPrevented || isTypingTarget(event)) return null;
  if (isEditorOpen()) return null;
  return findAction(readKeymap(), combo);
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
