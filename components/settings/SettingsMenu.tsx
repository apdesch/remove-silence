"use client";

import { useContext, type FC } from "react";
import { Settings } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/ui/DropdownMenuSeparator";
import AppearanceSegments from "./AppearanceSegments";
import PlaybackOptions from "./PlaybackOptions";
import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import ThemeOptions from "./ThemeOptions";

const triggerClassName = "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const itemClassName = "flex h-8 cursor-default items-center rounded-sm px-2 text-sm text-foreground outline-none data-[highlighted]:bg-muted pointer-coarse:h-11";

const SettingsMenu: FC = () => {
  const openShortcuts = useContext(OpenShortcutsContext);
  return (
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
        <DropdownMenuSeparator />
        <DropdownMenu.Item className={itemClassName} onSelect={openShortcuts}>
          Keyboard shortcuts…
        </DropdownMenu.Item>
      </DropdownMenuContent>
    </DropdownMenu.Root>
  );
};

export default SettingsMenu;
