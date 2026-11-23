import type { FC } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

type DropdownMenuLabelProps = { children: string };

const DropdownMenuLabel: FC<DropdownMenuLabelProps> = ({ children }) => (
  <DropdownMenu.Label className="px-2 py-1.5 text-xs font-medium">
    {children}
  </DropdownMenu.Label>
);

export default DropdownMenuLabel;
