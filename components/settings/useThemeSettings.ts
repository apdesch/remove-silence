import { useSyncExternalStore } from "react";
import {
  readAppearance,
  readServerAppearance,
  readServerSystemDark,
  readServerThemeId,
  readSystemDark,
  readThemeId,
  subscribeToSystemDark,
  subscribeToTheme
} from "@/lib/theme/themeStore";

const useAppearance = () => {
  return useSyncExternalStore(
    subscribeToTheme,
    readAppearance,
    readServerAppearance
  );
};

const useThemeId = () => {
  return useSyncExternalStore(subscribeToTheme, readThemeId, readServerThemeId);
};

const useIsDark = () => {
  const appearance = useAppearance();
  const systemIsDark = useSyncExternalStore(
    subscribeToSystemDark,
    readSystemDark,
    readServerSystemDark
  );
  if (appearance === "system") return systemIsDark;
  return appearance === "dark";
};

export { useAppearance, useIsDark, useThemeId };
