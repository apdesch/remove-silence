import type { RecordedCheck } from "./checkRecordedCombo";
import type { KeyPress } from "./comboFromPress";
import type { ActionId } from "./defaultKeymap";
import type { Keymap } from "./resolveKeymap";

import checkRecordedCombo from "./checkRecordedCombo";
import comboFromPress from "./comboFromPress";

type RecordedKey =
  | Readonly<{ type: "cancel" }>
  | Readonly<{ type: "save"; combo: string | null }>
  | Readonly<{ type: "ask"; combo: string; check: RecordedCheck }>;

// A key pressed while recording a shortcut: Esc cancels, Backspace (on
// its own) clears the binding, a modifier alone waits for the rest, and a
// combo is saved when free or asked about otherwise.
const decideRecordedKey = (
  press: KeyPress,
  keymap: Keymap,
  action: ActionId,
): RecordedKey | null => {
  const combo = comboFromPress(press);
  if (combo === "Escape") return { type: "cancel" };
  if (combo === "Backspace") return { type: "save", combo: null };
  if (!combo) return null;
  const check = checkRecordedCombo(keymap, action, combo);
  if (check.kind === "free") return { type: "save", combo };
  return { type: "ask", combo, check };
};

export type { RecordedKey };
export default decideRecordedKey;
