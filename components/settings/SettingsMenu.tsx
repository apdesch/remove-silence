"use client";

import type { FC } from "react";
import { Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdownMenu";
import AppearanceSegments from "./AppearanceSegments";
import ThemeOptions from "./ThemeOptions";

const triggerClassName = "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const SettingsMenu: FC = () => (
  <DropdownMenu>
    <DropdownMenuTrigger aria-label="Settings" className={triggerClassName}>
      <Settings className="size-4" aria-hidden />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuLabel>Appearance</DropdownMenuLabel>
      <AppearanceSegments />
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Theme</DropdownMenuLabel>
      <ThemeOptions />
    </DropdownMenuContent>
  </DropdownMenu>
);

export default SettingsMenu;
