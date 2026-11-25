import type { StepRange } from "@/lib/clampToStep";
import type { DetectionField } from "./defaultDetectionValues";

type FieldConfig = StepRange & {
  key: DetectionField;
  label: string;
  unit: string;
  hint: string;
};

// The four detection settings: their sliders' ranges and wording, shared by
// the panel and by saved presets, which are clamped to the same ranges.
const detectionFields: readonly FieldConfig[] = [
  {
    key: "thresholdDb",
    label: "Threshold",
    unit: "dB",
    minimum: -80,
    maximum: 0,
    step: 0.5,
    hint: "Quieter than this counts as silence.",
  },
  {
    key: "preHeadFrames",
    label: "Pre head",
    unit: "fr",
    minimum: 0,
    maximum: 48,
    step: 1,
    hint: "Kept before speech starts.",
  },
  {
    key: "postTailFrames",
    label: "Post tail",
    unit: "fr",
    minimum: 0,
    maximum: 48,
    step: 1,
    hint: "Kept after speech ends.",
  },
  {
    key: "minimumFrames",
    label: "Minimum to strip",
    unit: "fr",
    minimum: 1,
    maximum: 240,
    step: 1,
    hint: "Shorter pauses are left alone.",
  },
];

export default detectionFields;
