import normalizeCombo from "./normalizeCombo";
import actionIds from "./actionIds";
import type { ActionId } from "./defaultKeymap";
import type { Keymap } from "./resolveKeymap";

const findConflict = (keymap: Keymap, combo: string, except: ActionId) => {
  const normalized = normalizeCombo(combo);
  const owner = actionIds.find((actionId) => {
    return actionId !== except && keymap[actionId].includes(normalized ?? "");
  });
  return owner ?? null;
};

export default findConflict;
