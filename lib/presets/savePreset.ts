import type { DetectionPreset } from "./parseDetectionPresets";

// Replaces the preset with the same name in place, or adds it at the end.
const savePreset = (
  presets: readonly DetectionPreset[],
  preset: DetectionPreset,
) => {
  const isNew = !presets.some((saved) => saved.name === preset.name);
  if (isNew) return [...presets, preset];
  return presets.map((saved) => {
    return saved.name === preset.name ? preset : saved;
  });
};

export default savePreset;
