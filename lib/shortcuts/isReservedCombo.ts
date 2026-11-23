import normalizeCombo from "./normalizeCombo";

const reservedCombos = new Set([
  "Tab",
  "Shift+Tab",
  "Escape",
  "F11",
  "Ctrl+Tab",
  "Ctrl+W",
  "Ctrl+T",
  "Ctrl+N",
  "Ctrl+Shift+W",
  "Ctrl+Shift+T",
  "Ctrl+Shift+N",
  "Meta+W",
  "Meta+T",
  "Meta+N",
  "Meta+Q",
  "Shift+Meta+W",
  "Shift+Meta+T",
  "Shift+Meta+N",
]);

const isReservedCombo = (combo: string) => {
  return reservedCombos.has(normalizeCombo(combo) ?? "");
};

export default isReservedCombo;
