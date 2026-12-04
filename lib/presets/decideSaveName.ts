import type { DetectionPreset } from "./parseDetectionPresets";

import presetLimits from "./presetLimits";

type SaveDecision = "invalid" | "replace" | "full" | "save";

const { maxPresets, maxNameLength } = presetLimits;

// What saving under a typed name does (DESIGN_SPEC "Detection presets"):
// an existing name asks to replace, a new one saves unless there are
// already 20, and an empty or too-long name can't be saved.
const decideSaveName = (
  presets: readonly DetectionPreset[],
  typed: string,
): SaveDecision => {
  const name = typed.trim();
  if (name.length === 0 || name.length > maxNameLength) return "invalid";
  if (presets.some((preset) => preset.name === name)) return "replace";
  return presets.length >= maxPresets ? "full" : "save";
};

export default decideSaveName;
