import type { Platform } from "./getComboLabelParts";

// macOS and iOS use ⌘ where everyone else uses Ctrl.
const detectPlatform = (userAgent: string): Platform => {
  return /Mac|iPhone|iPad/.test(userAgent) ? "mac" : "other";
};

export default detectPlatform;
