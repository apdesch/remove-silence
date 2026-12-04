import type { DetectionPreset } from "@/lib/presets/parseDetectionPresets";

import parseDetectionPresets from "@/lib/presets/parseDetectionPresets";
import savePreset from "@/lib/presets/savePreset";

import createStoredText from "@/components/storage/createStoredText";
import useStoredText from "@/components/storage/useStoredText";

// Versioned, so a future format can start fresh instead of misreading.
const storedPresets = createStoredText("detectionPresets.v1");

const store = (presets: readonly DetectionPreset[]) => {
  storedPresets.write(JSON.stringify(presets));
};

// Saved detection presets, shared with other tabs.
const useDetectionPresets = () => {
  const presets = parseDetectionPresets(useStoredText(storedPresets));
  return {
    presets,
    save: (preset: DetectionPreset) => store(savePreset(presets, preset)),
    remove: (name: string) => {
      store(presets.filter((preset) => preset.name !== name));
    },
  };
};

export default useDetectionPresets;
