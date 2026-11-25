import { useSyncExternalStore } from "react";
import parseDetectionPresets, {
  type DetectionPreset,
} from "@/lib/presets/parseDetectionPresets";
import savePreset from "@/lib/presets/savePreset";

// Versioned, so a future format can start fresh instead of misreading.
const presetsKey = "detectionPresets.v1";
const changeEvent = "detectionpresetschange";

const subscribe = (onChange: () => void) => {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const readStored = () => {
  try {
    return localStorage.getItem(presetsKey);
  } catch {
    return null;
  }
};

const store = (presets: readonly DetectionPreset[]) => {
  try {
    localStorage.setItem(presetsKey, JSON.stringify(presets));
  } catch {
    // Storage is blocked: the presets last until the page reloads.
  }
  window.dispatchEvent(new Event(changeEvent));
};

// Saved detection presets, shared with other tabs.
const useDetectionPresets = () => {
  const stored = useSyncExternalStore(subscribe, readStored, () => null);
  const presets = parseDetectionPresets(stored);
  return {
    presets,
    save: (preset: DetectionPreset) => store(savePreset(presets, preset)),
    remove: (name: string) => {
      store(presets.filter((preset) => preset.name !== name));
    },
  };
};

export default useDetectionPresets;
