import type { DetectionValues } from "@/lib/detect/defaultDetectionValues";
import type { DetectionPreset } from "./parseDetectionPresets";

import detectionFields from "@/lib/detect/detectionFields";

// The preset the sliders are on, if any; the picker shows "Custom" when
// they match none.
const findMatchingPreset = (
  presets: readonly DetectionPreset[],
  values: DetectionValues,
) => {
  const match = presets.find((preset) => {
    return detectionFields.every((field) => {
      return preset.values[field.key] === values[field.key];
    });
  });
  return match ?? null;
};

export default findMatchingPreset;
