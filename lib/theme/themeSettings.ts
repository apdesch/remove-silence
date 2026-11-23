import { DEFAULT_THEME_ID, THEMES } from "./themes";

type Appearance = "system" | "light" | "dark";

const APPEARANCES: readonly Appearance[] = ["system", "light", "dark"];
const THEME_STORAGE_KEY = "remove-silence.theme";
const APPEARANCE_STORAGE_KEY = "remove-silence.appearance";
const THEME_IDS = THEMES.map((theme) => theme.id);

const parseAppearance = (value: unknown): Appearance => {
  const match = APPEARANCES.find((appearance) => appearance === value);
  return match ?? "system";
};

const parseThemeId = (value: unknown) => {
  const match = THEME_IDS.find((id) => id === value);
  return match ?? DEFAULT_THEME_ID;
};

const APPLY_STORED_THEME = `
  const read = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const theme = read(settings.themeKey);
  const appearance = read(settings.appearanceKey);
  const root = document.documentElement;
  root.dataset.theme = settings.themeIds.includes(theme)
    ? theme
    : settings.defaultThemeId;
  root.dataset.appearance = settings.appearances.includes(appearance)
    ? appearance
    : "system";
  root.classList.toggle("light", root.dataset.appearance === "light");
  root.classList.toggle("dark", root.dataset.appearance === "dark");`;

const buildThemeScript = () => {
  const settings = JSON.stringify({
    themeIds: THEME_IDS,
    appearances: APPEARANCES,
    themeKey: THEME_STORAGE_KEY,
    appearanceKey: APPEARANCE_STORAGE_KEY,
    defaultThemeId: DEFAULT_THEME_ID
  });
  return `(() => {const settings = ${settings};${APPLY_STORED_THEME}})();`;
};

export type { Appearance };
export {
  APPEARANCE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  buildThemeScript,
  parseAppearance,
  parseThemeId
};
