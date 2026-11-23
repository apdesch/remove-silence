import normalizeCombo from "./normalizeCombo";

const warningCombos = new Set([
  "F5",
  "Ctrl+R",
  "Ctrl+L",
  "Ctrl+P",
  "Meta+R",
  "Meta+L",
  "Meta+P",
]);

const needsWarning = (combo: string) => {
  return warningCombos.has(normalizeCombo(combo) ?? "");
};

export default needsWarning;
