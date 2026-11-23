import { DEFAULT_THEME_ID } from "./themes";
import {
  APPEARANCE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  parseAppearance,
  parseThemeId,
  type Appearance
} from "./themeSettings";

const subscribeToTheme = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-appearance"]
  });
  return () => observer.disconnect();
};

const readAppearance = () => {
  return parseAppearance(document.documentElement.dataset.appearance);
};

const readThemeId = () => {
  return parseThemeId(document.documentElement.dataset.theme);
};

const DARK_QUERY = "(prefers-color-scheme: dark)";

const subscribeToSystemDark = (onChange: () => void) => {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const readSystemDark = () => window.matchMedia(DARK_QUERY).matches;

const readServerSystemDark = () => false;

const readServerAppearance = (): Appearance => "system";

const readServerThemeId = () => DEFAULT_THEME_ID;

const saveSetting = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked: the choice still applies until the page reloads.
  }
};

const setAppearance = (appearance: Appearance) => {
  const root = document.documentElement;
  root.dataset.appearance = appearance;
  root.classList.toggle("light", appearance === "light");
  root.classList.toggle("dark", appearance === "dark");
  saveSetting(APPEARANCE_STORAGE_KEY, appearance);
};

const setThemeId = (themeId: string) => {
  document.documentElement.dataset.theme = themeId;
  saveSetting(THEME_STORAGE_KEY, themeId);
};

export {
  readAppearance,
  readServerAppearance,
  readServerSystemDark,
  readServerThemeId,
  readSystemDark,
  readThemeId,
  setAppearance,
  setThemeId,
  subscribeToSystemDark,
  subscribeToTheme
};
