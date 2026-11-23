"use client";

import type { FC } from "react";
import { Moon, Sun } from "lucide-react";
import { useIsDark } from "@/components/settings/useThemeSettings";
import { IconButton } from "@/components/ui/iconButton";
import { setAppearance } from "@/lib/theme/themeStore";

const AppearanceToggle: FC = () => {
  const isDark = useIsDark();
  const toggleAppearance = () => setAppearance(isDark ? "light" : "dark");

  if (isDark) {
    return (
      <IconButton label="Switch to light" onClick={toggleAppearance}>
        <Sun className="size-4" />
      </IconButton>
    );
  }
  return (
    <IconButton label="Switch to dark" onClick={toggleAppearance}>
      <Moon className="size-4" />
    </IconButton>
  );
};

export default AppearanceToggle;
