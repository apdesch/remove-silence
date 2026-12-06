import { Settings } from "lucide-react";

import type { ComponentProps, FC } from "react";

import ButtonTooltip from "@/components/ui/ButtonTooltip";

const gearClassName = "inline-flex size-8 shrink-0 pointer-coarse:size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:bg-muted data-[state=open]:text-foreground";

// The header's gear: the trigger of both the Settings menu and the phone's
// Settings sheet, so they look and are named the same.
const GearButton: FC<ComponentProps<"button">> = (props) => (
  <ButtonTooltip label="Settings">
    <button
      type="button"
      aria-label="Settings"
      className={gearClassName}
      {...props}
    >
      <Settings className="size-4" aria-hidden />
    </button>
  </ButtonTooltip>
);

export default GearButton;
