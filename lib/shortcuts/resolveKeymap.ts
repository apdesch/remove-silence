import normalizeCombo from "./normalizeCombo";
import type { Platform } from "./getComboLabelParts";
import isReservedCombo from "./isReservedCombo";
import actionIds from "./actionIds";
import defaultKeymap from "./defaultKeymap";
import type { ActionId } from "./actionIds";

type Keymap = Readonly<Record<ActionId, readonly string[]>>;

type Claim = Readonly<{
  claimed: ReadonlySet<string>;
  keymap: Readonly<Partial<Record<ActionId, readonly string[]>>>;
}>;

const maxBindings = 2;

const resolvePlatformModifier = (combo: string, platform: Platform) => {
  const primary = platform === "mac" ? "Meta" : "Ctrl";
  return normalizeCombo(combo.replace(/^Mod\+/, `${primary}+`)) ?? combo;
};

const parseOverride = (value: unknown): readonly string[] | null => {
  if (!Array.isArray(value) || value.length > maxBindings) return null;
  const combos = value.map((item) => {
    return typeof item === "string" ? normalizeCombo(item) : null;
  });
  const isValid = combos.every((combo) => {
    return combo !== null && !isReservedCombo(combo);
  });
  if (!isValid) return null;
  return combos as string[];
};

const readOverrides = (overrides: unknown) => {
  const isObject = typeof overrides === "object" && overrides !== null;
  const source = isObject ? (overrides as Record<string, unknown>) : {};
  return new Map(
    actionIds.flatMap((actionId) => {
      const combos = parseOverride(source[actionId]);
      return combos ? [[actionId, combos] as const] : [];
    }),
  );
};

const resolveDefaults = (actionId: ActionId, platform: Platform) => {
  return defaultKeymap[actionId].map((combo) => {
    return resolvePlatformModifier(combo, platform);
  });
};

const claimOverrides = (
  parsed: ReadonlyMap<ActionId, readonly string[]>,
): Claim => {
  const claimed = new Set<string>();
  const keymap: Partial<Record<ActionId, readonly string[]>> = {};
  for (const [actionId, combos] of parsed) {
    if (combos.some((combo) => claimed.has(combo))) continue;
    keymap[actionId] = combos;
    for (const combo of combos) claimed.add(combo);
  }
  return { claimed, keymap };
};

const claimDefaults = (claim: Claim, platform: Platform) => {
  const claimed = new Set(claim.claimed);
  const keymap = { ...claim.keymap };
  for (const actionId of actionIds) {
    if (actionId in keymap) continue;
    const free = resolveDefaults(actionId, platform).filter((combo) => {
      return !claimed.has(combo);
    });
    keymap[actionId] = free;
    for (const combo of free) claimed.add(combo);
  }
  return keymap as Keymap;
};

const resolveKeymap = (overrides: unknown, platform: Platform): Keymap => {
  const withOverrides = claimOverrides(readOverrides(overrides));
  return claimDefaults(withOverrides, platform);
};

export type { Keymap };
export default resolveKeymap;
