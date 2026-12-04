import { useEffect } from "react";

import type { FoundAction } from "@/lib/shortcuts/findAction";

import comboFromPress from "@/lib/shortcuts/comboFromPress";
import findAction from "@/lib/shortcuts/findAction";

import isFocusKey from "./isFocusKey";
import isTypingTarget from "./isTypingTarget";
import readKeymap from "./readKeymap";

// Returns whether the action was handled; unhandled keys keep their
// browser behavior.
type ActionHandler = (found: FoundAction) => boolean;

// While the shortcut editor is open it owns the keyboard, so pressing a key
// never triggers an action behind it.
const isEditorOpen = () => {
  return document.querySelector("[data-shortcut-editor]") !== null;
};

const findBoundAction = (event: KeyboardEvent) => {
  const combo = comboFromPress(event);
  if (!combo || isEditorOpen()) return null;
  return findAction(readKeymap(), combo);
};

const readAction = (event: KeyboardEvent) => {
  if (event.defaultPrevented || isTypingTarget(event)) return null;
  return findBoundAction(event);
};

// A bound focus key never presses the button or moves focus, even when no
// listener could run its action just then (Export with nothing left).
const blockFocusKey = (event: KeyboardEvent) => {
  if (!isFocusKey(event) || isTypingTarget(event)) return;
  if (findBoundAction(event) !== null) event.preventDefault();
};

// App-wide keys from the shortcut table (DESIGN_SPEC §11). Several parts of
// the app can listen; each handles only the actions it owns.
const useShortcuts = (onAction: ActionHandler) => {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const found = readAction(event);
      if (found && onAction(found)) event.preventDefault();
    };
    // Focus keys are caught before the control sees them: a menu trigger
    // opens on keydown, and cancelling keydown stops a click or a Tab.
    const handleEarly = (event: KeyboardEvent) => {
      if (isFocusKey(event)) handleKey(event);
    };
    // The document's capture runs after every window capture, so each
    // listener gets its turn before the press is blocked.
    window.addEventListener("keydown", handleEarly, true);
    document.addEventListener("keydown", blockFocusKey, true);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleEarly, true);
      document.removeEventListener("keydown", blockFocusKey, true);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onAction]);
};

export default useShortcuts;
