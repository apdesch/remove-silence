import normalizeCombo from "./normalizeCombo";
import modifierOrder from "./modifierOrder";

type Platform = "mac" | "other";

const keyLabels: Readonly<Record<string, string>> = {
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
  Backquote: "`",
};

type Modifier = (typeof modifierOrder)[number];

type PlatformLabels = Readonly<Record<Platform, readonly string[]>>;

const modifierLabelsByPlatform: PlatformLabels = {
  mac: ["⌃", "⌥", "⇧", "⌘"],
  other: ["Ctrl", "Alt", "Shift", "Super"],
};

const getComboLabelParts = (combo: string, platform: Platform) => {
  const normalized = normalizeCombo(combo);
  if (!normalized) return [];
  const parts = normalized.split("+");
  const mainKey = parts.at(-1) ?? "";
  const modifierLabels = parts.slice(0, -1).map((modifier) => {
    const index = modifierOrder.indexOf(modifier as Modifier);
    return modifierLabelsByPlatform[platform][index] ?? modifier;
  });
  return [...modifierLabels, keyLabels[mainKey] ?? mainKey];
};

export type { Platform };
export default getComboLabelParts;
