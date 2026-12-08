import type { ActionId } from "./defaultKeymap";
import type { Keymap } from "./resolveKeymap";

import findConflict from "./findConflict";

type Overrides = Readonly<Partial<Record<ActionId, readonly string[]>>>;

type BindingChange = Readonly<{
  action: ActionId;
  slot: number;
  combo: string | null;
}>;

const withSlot = (combos: readonly string[], change: BindingChange) => {
  const next = [...combos];
  if (change.combo === null) next.splice(change.slot, 1);
  else next[change.slot] = change.combo;
  return [...new Set(next)];
};

// Sets one of an action's (up to two) bindings, or clears it with null.
// A combo another action holds is taken from it (the editor's Replace),
// leaving that action with what remains, possibly nothing.
const changeBinding = (
  keymap: Keymap,
  overrides: Overrides,
  change: BindingChange,
): Overrides => {
  const { action, combo } = change;
  const changed = { ...overrides, [action]: withSlot(keymap[action], change) };
  const holder = combo === null ? null : findConflict(keymap, combo, action);
  if (!holder) return changed;
  return {
    ...changed,
    [holder]: keymap[holder].filter((held) => held !== combo),
  };
};

export type { BindingChange, Overrides };
export default changeBinding;
