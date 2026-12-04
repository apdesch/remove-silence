import type { ActionId } from "./defaultKeymap";
import type { Keymap } from "./resolveKeymap";

import findConflict from "./findConflict";
import isReservedCombo from "./isReservedCombo";
import normalizeCombo from "./normalizeCombo";

const warningCombos = new Set([
  "F5",
  "Ctrl+R",
  "Ctrl+L",
  "Ctrl+P",
  "Meta+R",
  "Meta+L",
  "Meta+P",
]);

const needsWarning = (combo: string) => {
  return warningCombos.has(normalizeCombo(combo) ?? "");
};

type RecordedCheck =
  | Readonly<{ kind: "free" }>
  | Readonly<{ kind: "reserved"; isBuiltIn: boolean }>
  | Readonly<{ kind: "taken"; holder: ActionId }>
  | Readonly<{ kind: "warn" }>;

const builtIn = new Set(["Escape"]);

// What happens to a combo recorded for an action (DESIGN_SPEC §12):
// reserved combos are rejected (built into the app, or kept by the
// browser), one held by another action asks to Replace, a browser combo
// pages may take (reload, address bar, print) asks first, and any other
// is free.
const checkRecordedCombo = (
  keymap: Keymap,
  action: ActionId,
  combo: string,
): RecordedCheck => {
  const isBuiltIn = builtIn.has(combo);
  if (isReservedCombo(combo)) return { kind: "reserved", isBuiltIn };
  const holder = findConflict(keymap, combo, action);
  if (holder) return { kind: "taken", holder };
  return needsWarning(combo) ? { kind: "warn" } : { kind: "free" };
};

export type { RecordedCheck };
export default checkRecordedCombo;
