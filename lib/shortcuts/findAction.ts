import type { ActionId } from "./defaultKeymap";
import type { Keymap } from "./resolveKeymap";

import actionIds from "./actionIds";

type FoundAction = Readonly<{ action: ActionId; isLarge: boolean }>;

const ownerOf = (keymap: Keymap, combo: string) => {
  return actionIds.find((action) => keymap[action].includes(combo)) ?? null;
};

// The action bound to a combo. Alt with any binding that has no Alt
// binding of its own means the same action, ten times larger (the nudges).
const findAction = (keymap: Keymap, combo: string): FoundAction | null => {
  const action = ownerOf(keymap, combo);
  if (action) return { action, isLarge: false };
  if (!combo.startsWith("Alt+")) return null;
  const withoutAlt = ownerOf(keymap, combo.slice("Alt+".length));
  return withoutAlt && { action: withoutAlt, isLarge: true };
};

export type { FoundAction };
export default findAction;
