import { useSyncExternalStore } from "react";

import type { Appearance } from "@/lib/theme/appearances";

import appearanceStorageKey from "@/lib/theme/appearanceStorageKey";
import defaultThemeId from "@/lib/theme/defaultThemeId";
import parseAppearance from "@/lib/theme/parseAppearance";
import parseThemeId from "@/lib/theme/parseThemeId";
import themeStorageKey from "@/lib/theme/themeStorageKey";

// The theme lives on <html>, where the inline script puts it before the
// first paint. The hook reads it from there instead of keeping a copy.
const darkQuery = "(prefers-color-scheme: dark)";

const subscribeToRoot = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-appearance"],
  });
  return () => observer.disconnect();
};

const subscribeToSystem = (onChange: () => void) => {
  const query = window.matchMedia(darkQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const readThemeId = () => {
  return parseThemeId(document.documentElement.dataset.theme);
};

const readAppearance = () => {
  return parseAppearance(document.documentElement.dataset.appearance);
};

const readSystemDark = () => window.matchMedia(darkQuery).matches;

const saveSetting = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is blocked: the choice still applies until the page reloads.
  }
};

const setThemeId = (themeId: string) => {
  document.documentElement.dataset.theme = themeId;
  saveSetting(themeStorageKey, themeId);
};

const setAppearance = (appearance: Appearance) => {
  const root = document.documentElement;
  root.dataset.appearance = appearance;
  root.classList.toggle("light", appearance === "light");
  root.classList.toggle("dark", appearance === "dark");
  saveSetting(appearanceStorageKey, appearance);
};

const readServerThemeId = () => defaultThemeId;

const readServerAppearance = (): Appearance => "system";

const useThemeId = () => {
  return useSyncExternalStore(subscribeToRoot, readThemeId, readServerThemeId);
};

const useAppearance = () => {
  return useSyncExternalStore(
    subscribeToRoot,
    readAppearance,
    readServerAppearance,
  );
};

const useSystemDark = () => {
  return useSyncExternalStore(subscribeToSystem, readSystemDark, () => false);
};

const useTheme = () => {
  const themeId = useThemeId();
  const appearance = useAppearance();
  const isSystemDark = useSystemDark();
  const isFollowingSystem = appearance === "system";
  const isDark = appearance === "dark" || (isFollowingSystem && isSystemDark);
  return {
    themeId,
    appearance,
    isDark,
    setThemeId,
    setAppearance,
  };
};

export default useTheme;
