"use client";

import { Moon, Sun } from "lucide-react";
import { useIsDark } from "@/components/settings/useThemeSettings";
import { IconButton } from "@/components/ui/iconButton";
import { setAppearance } from "@/lib/theme/themeStore";

const AppearanceToggle = () => {
  const isDark = useIsDark();
  const label = isDark ? "Switch to light" : "Switch to dark";
  const toggle = () => setAppearance(isDark ? "light" : "dark");
  return (
    <IconButton label={label} onClick={toggle}>
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </IconButton>
  );
};

export default AppearanceToggle;
