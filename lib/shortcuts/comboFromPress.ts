import modifierOrder from "./modifierOrder";

type KeyPress = Readonly<{
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}>;

const modifierKeys = new Set(["Control", "Alt", "Shift", "Meta", "OS"]);

const namedCodes = new Set([
  "Space",
  "Enter",
  "Escape",
  "Tab",
  "Backspace",
  "Delete",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
]);

const mainKeyFromPress = ({ key, code }: KeyPress) => {
  if (/^[a-z]$/i.test(key)) return key.toUpperCase();
  const digit = /^Digit(\d)$/.exec(code)?.[1];
  if (digit) return digit;
  if (namedCodes.has(code) || /^F\d{1,2}$/.test(code)) return code;
  if (code.length === 0) return null;
  return code;
};

const comboFromPress = (press: KeyPress) => {
  if (modifierKeys.has(press.key)) return null;
  const mainKey = mainKeyFromPress(press);
  if (!mainKey) return null;
  const held = [press.ctrlKey, press.altKey, press.shiftKey, press.metaKey];
  const modifiers = modifierOrder.filter((_, index) => held[index]);
  return [...modifiers, mainKey].join("+");
};

export type { KeyPress };
export default comboFromPress;
