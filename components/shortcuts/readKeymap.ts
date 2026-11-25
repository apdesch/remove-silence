import detectPlatform from "@/lib/shortcuts/detectPlatform";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";
import shortcutsStorageKey from "./shortcutsStorageKey";

const readStoredText = () => {
  try {
    return localStorage.getItem(shortcutsStorageKey);
  } catch {
    return null;
  }
};

const parseOverrides = (text: string | null): unknown => {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
};

// The keymap in use: the saved changes over the defaults. resolveKeymap
// drops anything invalid (unknown actions, bad or reserved combos, new
// conflicts), and unreadable storage falls back to the defaults.
const readKeymap = (text: string | null = readStoredText()) => {
  const platform = detectPlatform(navigator.userAgent);
  return resolveKeymap(parseOverrides(text), platform);
};

export default readKeymap;
