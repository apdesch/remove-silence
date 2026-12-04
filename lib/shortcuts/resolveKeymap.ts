import type { ActionId } from "./defaultKeymap";
import type { Platform } from "./getComboLabelParts";

import actionIds from "./actionIds";
import defaultKeymap from "./defaultKeymap";
import isReservedCombo from "./isReservedCombo";
import normalizeCombo from "./normalizeCombo";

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
  const combos: string[] = [];
  for (const item of value) {
    const combo = typeof item === "string" ? normalizeCombo(item) : null;
    if (combo === null || isReservedCombo(combo)) return null;
    combos.push(combo);
  }
  return combos;
};

const readOverride = (overrides: unknown, actionId: ActionId): unknown => {
  if (typeof overrides !== "object" || overrides === null) return undefined;
  return Reflect.get(overrides, actionId);
};

const readOverrides = (overrides: unknown) => {
  const entries: [ActionId, readonly string[]][] = [];
  for (const actionId of actionIds) {
    const combos = parseOverride(readOverride(overrides, actionId));
    if (combos) entries.push([actionId, combos]);
  }
  return new Map(entries);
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

const freeDefaults = (
  actionId: ActionId,
  platform: Platform,
  claimed: ReadonlySet<string>,
) => {
  return resolveDefaults(actionId, platform).filter((combo) => {
    return !claimed.has(combo);
  });
};

// Every action ends up with its override if it has one, otherwise the
// defaults no override has already claimed.
const claimDefaults = (claim: Claim, platform: Platform): Keymap => {
  const claimed = new Set(claim.claimed);
  const keymap: Record<ActionId, readonly string[]> = { ...defaultKeymap };
  for (const actionId of actionIds) {
    const combos =
      claim.keymap[actionId] ?? freeDefaults(actionId, platform, claimed);
    keymap[actionId] = combos;
    for (const combo of combos) claimed.add(combo);
  }
  return keymap;
};

const resolveKeymap = (overrides: unknown, platform: Platform): Keymap => {
  const withOverrides = claimOverrides(readOverrides(overrides));
  return claimDefaults(withOverrides, platform);
};

export type { Keymap };
export default resolveKeymap;
