import modifierOrder from "./modifierOrder";

type SplitCombo = Readonly<{
  mainKey: string;
  modifiers: readonly (string | undefined)[];
}>;

const toModifier = (part: string) => {
  const lowered = part.toLowerCase();
  return modifierOrder.find((modifier) => modifier.toLowerCase() === lowered);
};

const isModifier = (part: string) => toModifier(part) !== undefined;

const splitCombo = (text: string) => {
  const parts = text.split("+").map((part) => part.trim());
  const lastPart = parts.at(-1) ?? "";
  return {
    mainKey: lastPart.length === 1 ? lastPart.toUpperCase() : lastPart,
    modifiers: parts.slice(0, -1).map(toModifier),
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
  const ordered = modifierOrder.filter((modifier) => {
    return combo.modifiers.includes(modifier);
  });
  return [...ordered, combo.mainKey].join("+");
};

export default normalizeCombo;
