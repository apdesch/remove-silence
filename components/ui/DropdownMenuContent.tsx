import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import type { DropdownMenuContentProps } from "@radix-ui/react-dropdown-menu";
import type { FC } from "react";


const contentClassName = "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-60 overflow-y-auto rounded-lg border border-border bg-card p-1 text-foreground shadow-md";

const DropdownMenuContent: FC<DropdownMenuContentProps> = (props) => (
  <DropdownMenu.Portal>
    <DropdownMenu.Content
      sideOffset={4}
      className={contentClassName}
      {...props}
    />
  </DropdownMenu.Portal>
);

export default DropdownMenuContent;
