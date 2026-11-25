import detectPlatform from "@/lib/shortcuts/detectPlatform";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";
import readStoredShortcuts from "./readStoredShortcuts";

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
const readKeymap = (text: string | null = readStoredShortcuts()) => {
  const platform = detectPlatform(navigator.userAgent);
  return resolveKeymap(parseOverrides(text), platform);
};

export default readKeymap;
