import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";

import type { DropdownMenuRadioItemProps } from "@radix-ui/react-dropdown-menu";
import type { FC } from "react";


const radioItemClassName = "relative flex cursor-default items-center gap-2 min-h-8 rounded-md py-1.5 pr-2 pl-8 text-sm outline-none select-none data-highlighted:bg-muted pointer-coarse:min-h-11";

const DropdownMenuRadioItem: FC<DropdownMenuRadioItemProps> = ({
  children,
  ...props
}) => (
  <DropdownMenu.RadioItem className={radioItemClassName} {...props}>
    <span className="absolute left-2 flex size-4 items-center justify-center">
      <DropdownMenu.ItemIndicator>
        <Check className="size-4" aria-hidden />
      </DropdownMenu.ItemIndicator>
    </span>
    {children}
  </DropdownMenu.RadioItem>
);

export default DropdownMenuRadioItem;
