"use client";

import { Moon, Sun } from "lucide-react";

import type { FC } from "react";

import useTheme from "@/components/theme/useTheme";
import IconButton from "@/components/ui/IconButton";

const AppearanceToggle: FC = () => {
  const { isDark, setAppearance } = useTheme();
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
