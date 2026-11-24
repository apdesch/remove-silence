"use client";

import type { FC } from "react";
import { Settings } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/ui/DropdownMenuSeparator";
import AppearanceSegments from "./AppearanceSegments";
import PlaybackOptions from "./PlaybackOptions";
import ThemeOptions from "./ThemeOptions";

const triggerClassName = "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const SettingsMenu: FC = () => (
  <DropdownMenu.Root>
    <DropdownMenu.Trigger aria-label="Settings" className={triggerClassName}>
      <Settings className="size-4" aria-hidden />
    </DropdownMenu.Trigger>
    <DropdownMenuContent align="end">
      <DropdownMenuLabel>Appearance</DropdownMenuLabel>
      <AppearanceSegments />
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Theme</DropdownMenuLabel>
      <ThemeOptions />
      <DropdownMenuSeparator />
      <PlaybackOptions />
    </DropdownMenuContent>
  </DropdownMenu.Root>
);

export default SettingsMenu;
