import { z } from "zod";

import type { StepRange } from "@/lib/clampToStep";
import type {
  DetectionField,
  DetectionValues,
} from "@/lib/detect/defaultDetectionValues";

import clampToStep from "@/lib/clampToStep";
import detectionFields from "@/lib/detect/detectionFields";

import presetLimits from "./presetLimits";

type DetectionPreset = Readonly<{ name: string; values: DetectionValues }>;

const { maxPresets, maxNameLength } = presetLimits;

const presetSchema: z.ZodType<DetectionPreset> = z.object({
  name: z.string(),
  values: z.object({
    thresholdDb: z.number(),
    preHeadFrames: z.number(),
    postTailFrames: z.number(),
    minimumFrames: z.number(),
  }),
});

const readJson = (text: string | null): unknown => {
  try {
    return text === null ? [] : JSON.parse(text);
  } catch {
    return [];
  }
};

type Field = StepRange & { key: DetectionField };

const clampValues = (values: DetectionValues): DetectionValues => {
  const clamped = { ...values };
  const clamp = (field: Field) => clampToStep(values[field.key], field);
  for (const field of detectionFields) clamped[field.key] = clamp(field);
  return clamped;
};

const toPreset = (entry: unknown): DetectionPreset | null => {
  const parsed = presetSchema.safeParse(entry);
  const name = parsed.data?.name.trim() ?? "";
  const isNamed = name.length > 0 && name.length <= maxNameLength;
  if (!parsed.success || !isNamed) return null;
  return { name, values: clampValues(parsed.data.values) };
};

// Saved presets are untrusted text: entries without a valid name or values
// are dropped, values are clamped to the slider ranges, a repeated name
// keeps its first, and at most 20 are kept.
const parseDetectionPresets = (text: string | null) => {
  const json = readJson(text);
  const entries: unknown[] = Array.isArray(json) ? json : [];
  const presets = entries.map(toPreset).filter((preset) => preset !== null);
  const unique = presets.filter((preset, index) => {
    return presets.findIndex((other) => other.name === preset.name) === index;
  });
  return unique.slice(0, maxPresets);
};

export type { DetectionPreset };
export default parseDetectionPresets;
