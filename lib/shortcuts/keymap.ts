import { normalizeCombo, type Platform } from "./combo";

const DEFAULT_KEYMAP = {
  openFile: ["Mod+O"],
  openExport: ["Mod+E"],
  playPause: ["Space"],
  shuttleReverse: ["J"],
  shuttleStop: ["K"],
  shuttleForward: ["L"],
  stepBack: ["ArrowLeft"],
  stepForward: ["ArrowRight"],
  secondBack: ["Shift+ArrowLeft"],
  secondForward: ["Shift+ArrowRight"],
  goToStart: ["Home"],
  goToEnd: ["End"],
  previousSilence: ["ArrowUp"],
  nextSilence: ["ArrowDown"],
  toggleSkipPreview: ["S"],
  toggleKeep: ["T"],
  deleteMarker: ["Delete", "Backspace"],
  nudgeStartBack: ["BracketLeft"],
  nudgeStartForward: ["BracketRight"],
  nudgeEndBack: ["Shift+BracketLeft"],
  nudgeEndForward: ["Shift+BracketRight"],
  rippleDelete: ["Shift+Delete"],
  undo: ["Mod+Z"],
  redo: ["Mod+Shift+Z", "Mod+Y"],
  zoomIn: ["Equal"],
  zoomOut: ["Minus"],
  zoomToFit: ["Shift+Z"],
  showShortcuts: ["Shift+Slash"]
} as const satisfies Record<string, readonly string[]>;

type ActionId = keyof typeof DEFAULT_KEYMAP;
type Keymap = Readonly<Record<ActionId, readonly string[]>>;
type Claim = Readonly<{ claimed: ReadonlySet<string>; keymap: Keymap }>;

const MAX_BINDINGS = 2;
const ACTION_IDS = Object.keys(DEFAULT_KEYMAP) as readonly ActionId[];
const RESERVED_COMBOS = new Set([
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
  "Shift+Meta+N"
]);
const WARNING_COMBOS = new Set([
  "F5",
  "Ctrl+R",
  "Ctrl+L",
  "Ctrl+P",
  "Meta+R",
  "Meta+L",
  "Meta+P"
]);

const isReservedCombo = (combo: string) => {
  return RESERVED_COMBOS.has(normalizeCombo(combo) ?? "");
};

const needsWarning = (combo: string) => {
  return WARNING_COMBOS.has(normalizeCombo(combo) ?? "");
};

const resolvePlatformModifier = (combo: string, platform: Platform) => {
  const primary = platform === "mac" ? "Meta" : "Ctrl";
  return normalizeCombo(combo.replace(/^Mod\+/, `${primary}+`)) ?? combo;
};

const parseOverride = (value: unknown): readonly string[] | null => {
  if (!Array.isArray(value) || value.length > MAX_BINDINGS) return null;
  const combos = value.map((item) => {
    return typeof item === "string" ? normalizeCombo(item) : null;
  });
  const isValid = combos.every((combo) => {
    return combo !== null && !isReservedCombo(combo);
  });
  return isValid ? (combos as string[]) : null;
};

const readOverrides = (overrides: unknown) => {
  const isObject = typeof overrides === "object" && overrides !== null;
  const source = isObject ? (overrides as Record<string, unknown>) : {};
  return new Map(
    ACTION_IDS.flatMap((actionId) => {
      const combos = parseOverride(source[actionId]);
      return combos ? [[actionId, combos] as const] : [];
    })
  );
};

const claimCombos = (
  claim: Claim,
  actionId: ActionId,
  combos: readonly string[]
) => {
  return {
    claimed: new Set([...claim.claimed, ...combos]),
    keymap: {
      ...claim.keymap,
      [actionId]: combos
    }
  };
};

const EMPTY_CLAIM: Claim = {
  claimed: new Set(),
  keymap: {} as Keymap
};

const resolveDefaults = (actionId: ActionId, platform: Platform) => {
  return DEFAULT_KEYMAP[actionId].map((combo) => {
    return resolvePlatformModifier(combo, platform);
  });
};

const claimOverrides = (parsed: ReadonlyMap<ActionId, readonly string[]>) => {
  return [...parsed].reduce<Claim>((claim, [actionId, combos]) => {
    const isTaken = combos.some((combo) => claim.claimed.has(combo));
    return isTaken ? claim : claimCombos(claim, actionId, combos);
  }, EMPTY_CLAIM);
};

const claimDefaults = (claim: Claim, platform: Platform) => {
  return ACTION_IDS.reduce<Claim>((current, actionId) => {
    if (actionId in current.keymap) return current;
    const free = resolveDefaults(actionId, platform).filter((combo) => {
      return !current.claimed.has(combo);
    });
    return claimCombos(current, actionId, free);
  }, claim);
};

const resolveKeymap = (overrides: unknown, platform: Platform): Keymap => {
  const withOverrides = claimOverrides(readOverrides(overrides));
  return claimDefaults(withOverrides, platform).keymap;
};

const findConflict = (keymap: Keymap, combo: string, except: ActionId) => {
  const normalized = normalizeCombo(combo);
  const owner = ACTION_IDS.find((actionId) => {
    return actionId !== except && keymap[actionId].includes(normalized ?? "");
  });
  return owner ?? null;
};

export { findConflict, isReservedCombo, needsWarning, resolveKeymap };
