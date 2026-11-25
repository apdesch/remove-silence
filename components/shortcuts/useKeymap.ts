import { useSyncExternalStore } from "react";
import type { Overrides } from "@/lib/shortcuts/changeBinding";
import type { Keymap } from "@/lib/shortcuts/resolveKeymap";
import readKeymap from "./readKeymap";
import readStoredShortcuts from "./readStoredShortcuts";
import shortcutsStorageKey from "./shortcutsStorageKey";

type KeymapStore = Readonly<{
  keymap: Keymap;
  overrides: Overrides;
  saveOverrides: (overrides: Overrides) => void;
}>;

const changeEvent = "keyboardshortcutschange";

const subscribe = (onChange: () => void) => {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const parseOverrides = (text: string | null): Overrides => {
  try {
    const value: unknown = text === null ? {} : JSON.parse(text);
    return typeof value === "object" && value !== null ? { ...value } : {};
  } catch {
    return {};
  }
};

const saveOverrides = (overrides: Overrides) => {
  try {
    localStorage.setItem(shortcutsStorageKey, JSON.stringify(overrides));
  } catch {
    // Storage is blocked: the change lasts until the page reloads.
  }
  window.dispatchEvent(new Event(changeEvent));
};

// The shortcut editor's view of the saved shortcuts, kept in step with
// other tabs; the key handler reads the same storage on each press.
const useKeymap = (): KeymapStore => {
  const stored = useSyncExternalStore(
    subscribe,
    readStoredShortcuts,
    () => null,
  );
  const keymap = readKeymap(stored);
  return { keymap, overrides: parseOverrides(stored), saveOverrides };
};

export type { KeymapStore };
export default useKeymap;
