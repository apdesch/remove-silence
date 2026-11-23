"use client";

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

const TRIGGER_CLASSES = [
  "inline-flex size-8 items-center justify-center rounded-md",
  "text-muted-foreground hover:bg-muted hover:text-foreground",
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
].join(" ");

const SettingsMenu = () => (
  <DropdownMenu>
    <DropdownMenuTrigger aria-label="Settings" className={TRIGGER_CLASSES}>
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
