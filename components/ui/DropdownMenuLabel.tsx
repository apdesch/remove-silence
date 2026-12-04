import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import type { FC } from "react";

type DropdownMenuLabelProps = { children: string };

const labelClassName = "px-2 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase";

const DropdownMenuLabel: FC<DropdownMenuLabelProps> = ({ children }) => (
  <DropdownMenu.Label className={labelClassName}>
    {children}
  </DropdownMenu.Label>
);

export default DropdownMenuLabel;
