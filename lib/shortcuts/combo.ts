type KeyPress = Readonly<{
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}>;
type Platform = "mac" | "other";
type SplitCombo = Readonly<{
  mainKey: string;
  modifiers: readonly (string | undefined)[];
}>;

const MODIFIERS = ["Ctrl", "Alt", "Shift", "Meta"] as const;
const MODIFIER_KEYS = new Set(["Control", "Alt", "Shift", "Meta", "OS"]);
const NAMED_CODES = new Set([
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
  "ArrowDown"
]);
const KEY_LABELS: Readonly<Record<string, string>> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  BracketLeft: "[",
  BracketRight: "]",
  Slash: "/",
  Backslash: "\\",
  Equal: "=",
  Minus: "−",
  Comma: ",",
  Period: ".",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`"
};
const MODIFIER_LABELS: Readonly<Record<Platform, readonly string[]>> = {
  mac: ["⌃", "⌥", "⇧", "⌘"],
  other: ["Ctrl", "Alt", "Shift", "Super"]
};

const toModifier = (part: string) => {
  const lowered = part.toLowerCase();
  return MODIFIERS.find((modifier) => modifier.toLowerCase() === lowered);
};

const isModifier = (part: string) => toModifier(part) !== undefined;

const mainKeyFromPress = ({ key, code }: KeyPress) => {
  if (/^[a-z]$/i.test(key)) return key.toUpperCase();
  const digit = /^Digit(\d)$/.exec(code)?.[1];
  if (digit) return digit;
  if (NAMED_CODES.has(code) || /^F\d{1,2}$/.test(code)) return code;
  if (code.length === 0) return null;
  return code;
};

const comboFromPress = (press: KeyPress) => {
  if (MODIFIER_KEYS.has(press.key)) return null;
  const mainKey = mainKeyFromPress(press);
  if (!mainKey) return null;
  const held = [press.ctrlKey, press.altKey, press.shiftKey, press.metaKey];
  const modifiers = MODIFIERS.filter((_, index) => held[index]);
  return [...modifiers, mainKey].join("+");
};

const splitCombo = (text: string) => {
  const parts = text.split("+").map((part) => part.trim());
  const lastPart = parts.at(-1) ?? "";
  return {
    mainKey: lastPart.length === 1 ? lastPart.toUpperCase() : lastPart,
    modifiers: parts.slice(0, -1).map(toModifier)
  };
};

const isValidCombo = ({ mainKey, modifiers }: SplitCombo) => {
  const hasDuplicates = new Set(modifiers).size !== modifiers.length;
  const hasUnknownModifier = modifiers.includes(undefined);
  const hasMainKey = mainKey.length > 0 && !isModifier(mainKey);
  return hasMainKey && !hasUnknownModifier && !hasDuplicates;
};

const normalizeCombo = (text: string) => {
  const combo = splitCombo(text);
  if (!isValidCombo(combo)) return null;
  const ordered = MODIFIERS.filter((modifier) => {
    return combo.modifiers.includes(modifier);
  });
  return [...ordered, combo.mainKey].join("+");
};

const getComboLabelParts = (combo: string, platform: Platform) => {
  const normalized = normalizeCombo(combo);
  if (!normalized) return [];
  const parts = normalized.split("+");
  const mainKey = parts.at(-1) ?? "";
  const modifierLabels = parts.slice(0, -1).map((modifier) => {
    const index = MODIFIERS.indexOf(modifier as (typeof MODIFIERS)[number]);
    return MODIFIER_LABELS[platform][index] ?? modifier;
  });
  return [...modifierLabels, KEY_LABELS[mainKey] ?? mainKey];
};

export type { KeyPress, Platform };
export { comboFromPress, getComboLabelParts, normalizeCombo };
