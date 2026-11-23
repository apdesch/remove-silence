import { useSyncExternalStore } from "react";
import {
  readAppearance,
  readServerAppearance,
  readServerThemeId,
  readThemeId,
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

export { useAppearance, useThemeId };
