import type { FC } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

const DropdownMenuSeparator: FC = () => (
  <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-border" />
);

export default DropdownMenuSeparator;
