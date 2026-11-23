import appearanceStorageKey from "./appearanceStorageKey";
import appearances from "./appearances";
import defaultThemeId from "./defaultThemeId";
import themeStorageKey from "./themeStorageKey";
import themes from "./themes";

const applyStoredTheme = `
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
    themeIds: themes.map((theme) => theme.id),
    appearances,
    themeKey: themeStorageKey,
    appearanceKey: appearanceStorageKey,
    defaultThemeId,
  });
  return `(() => {const settings = ${settings};${applyStoredTheme}})();`;
};

export default buildThemeScript;
