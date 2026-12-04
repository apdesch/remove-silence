"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useContext } from "react";

import type { FC } from "react";

import useScreenSize from "@/components/shell/useScreenSize";
import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuSeparator from "@/components/ui/DropdownMenuSeparator";

import AppearanceSegments from "./AppearanceSegments";
import GearButton from "./GearButton";
import PlaybackOptions from "./PlaybackOptions";
import SettingsSheet from "./SettingsSheet";
import ThemeOptions from "./ThemeOptions";

const itemClassName = "flex h-8 cursor-default items-center rounded-md px-2 text-sm text-foreground outline-none data-[highlighted]:bg-muted pointer-coarse:h-11";

// A dropdown on tablets and desktops; a phone gets the bottom sheet.
const SettingsMenu: FC = () => {
  const openShortcuts = useContext(OpenShortcutsContext);
  const screenSize = useScreenSize();
  if (screenSize === "phone") return <SettingsSheet />;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <GearButton />
      </DropdownMenu.Trigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Appearance</DropdownMenuLabel>
        <AppearanceSegments />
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
