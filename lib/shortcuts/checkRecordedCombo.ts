import type { ActionId } from "./defaultKeymap";
import findConflict from "./findConflict";
import isReservedCombo from "./isReservedCombo";
import needsWarning from "./needsWarning";
import type { Keymap } from "./resolveKeymap";

type RecordedCheck =
  | Readonly<{ kind: "free" }>
  | Readonly<{ kind: "reserved"; isBuiltIn: boolean }>
  | Readonly<{ kind: "taken"; holder: ActionId }>
  | Readonly<{ kind: "warn" }>;

const builtIn = new Set(["Tab", "Shift+Tab", "Escape"]);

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
