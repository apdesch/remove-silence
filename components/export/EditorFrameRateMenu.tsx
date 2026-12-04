import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronRight } from "lucide-react";

import type { FC } from "react";
import type { EditorFrameRate } from "@/lib/export/nle/editorFrameRates";

import editorFrameRates from "@/lib/export/nle/editorFrameRates";

import DropdownMenuRadioItem from "@/components/ui/DropdownMenuRadioItem";
import keepMenuOpen from "@/components/ui/keepMenuOpen";

type EditorFrameRateMenuProps = {
  editorRate: EditorFrameRate;
  onChoose: (id: string) => void;
};

const triggerClassName = "flex h-8 cursor-default items-center justify-between gap-6 rounded-md px-2 text-sm text-foreground outline-none data-[highlighted]:bg-muted data-[state=open]:bg-muted pointer-coarse:h-11";
const contentClassName = "z-50 min-w-40 rounded-lg border border-border bg-card p-1 text-foreground shadow-md";

// For audio files only, which have no frame rate of their own: the rate
// the editor timeline uses. Video files always keep their own.
const EditorFrameRateMenu: FC<EditorFrameRateMenuProps> = ({
  editorRate,
  onChoose,
}) => (
  <DropdownMenu.Sub>
    <DropdownMenu.SubTrigger className={triggerClassName}>
      Frame rate
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        {editorRate.label}
        <ChevronRight className="size-3.5" aria-hidden />
      </span>
    </DropdownMenu.SubTrigger>
    <DropdownMenu.Portal>
      <DropdownMenu.SubContent className={contentClassName} sideOffset={4}>
        <DropdownMenu.RadioGroup value={editorRate.id} onValueChange={onChoose}>
          {editorFrameRates.options.map((option) => (
            <DropdownMenuRadioItem
              key={option.id}
              value={option.id}
              onSelect={keepMenuOpen}
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.SubContent>
    </DropdownMenu.Portal>
  </DropdownMenu.Sub>
);

export default EditorFrameRateMenu;
