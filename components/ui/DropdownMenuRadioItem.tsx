import type { ComponentProps, FC } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";

type DropdownMenuRadioItemProps = ComponentProps<typeof DropdownMenu.RadioItem>;

const radioItemClassName = "relative flex cursor-default items-center gap-2 rounded-md py-1.5 pr-2 pl-8 text-sm outline-none select-none data-highlighted:bg-muted";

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
