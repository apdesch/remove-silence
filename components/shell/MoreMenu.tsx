"use client";

import type { FC } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Ellipsis, Moon, Redo2, Sun } from "lucide-react";
import useTheme from "@/components/theme/useTheme";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";

type MoreMenuProps = { canRedo: boolean; onRedo: () => void };

const triggerClassName = "inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
const itemClassName = "flex cursor-default items-center gap-2 rounded-md px-2 py-2 text-sm outline-none select-none data-disabled:opacity-50 data-highlighted:bg-muted";

// Phones only: the header actions that don't fit beside the file name.
const MoreMenu: FC<MoreMenuProps> = ({ canRedo, onRedo }) => {
  const { isDark, setAppearance } = useTheme();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger aria-label="More" className={triggerClassName}>
        <Ellipsis className="size-4" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenuContent align="end">
        <DropdownMenu.Item
          disabled={!canRedo}
          onSelect={onRedo}
          className={itemClassName}
        >
          <Redo2 className="size-4" aria-hidden />
          Redo
        </DropdownMenu.Item>
        <DropdownMenu.Item
          onSelect={() => setAppearance(isDark ? "light" : "dark")}
          className={itemClassName}
        >
          {isDark && <Sun className="size-4" aria-hidden />}
          {!isDark && <Moon className="size-4" aria-hidden />}
          {isDark ? "Switch to light" : "Switch to dark"}
        </DropdownMenu.Item>
      </DropdownMenuContent>
    </DropdownMenu.Root>
  );
};

export default MoreMenu;
