import type { Overrides } from "@/lib/shortcuts/changeBinding";
import type { Keymap } from "@/lib/shortcuts/resolveKeymap";

import useStoredText from "@/components/storage/useStoredText";

import readKeymap from "./readKeymap";
import storedShortcuts from "./storedShortcuts";

type KeymapStore = Readonly<{
  keymap: Keymap;
  overrides: Overrides;
  saveOverrides: (overrides: Overrides) => void;
}>;

const parseOverrides = (text: string | null): Overrides => {
  try {
    const value: unknown = text === null ? {} : JSON.parse(text);
    return typeof value === "object" && value !== null ? { ...value } : {};
  } catch {
    return {};
  }
};

const saveOverrides = (overrides: Overrides) => {
  storedShortcuts.write(JSON.stringify(overrides));
};

// The shortcut editor's view of the saved shortcuts, kept in step with
// other tabs; the key handler reads the same storage on each press.
const useKeymap = (): KeymapStore => {
  const stored = useStoredText(storedShortcuts);
  const keymap = readKeymap(stored);
  return { keymap, overrides: parseOverrides(stored), saveOverrides };
};

export type { KeymapStore };
export default useKeymap;
