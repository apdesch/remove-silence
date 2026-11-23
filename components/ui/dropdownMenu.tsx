import type { ComponentProps } from "react";
import * as Primitive from "@radix-ui/react-dropdown-menu";
import { Check } from "lucide-react";

const CONTENT_CLASSES = [
  "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-60",
  "overflow-y-auto rounded-lg border border-border bg-card p-1",
  "text-foreground shadow-md"
].join(" ");
const RADIO_ITEM_CLASSES = [
  "relative flex cursor-default items-center gap-2 rounded-md py-1.5 pr-2",
  "pl-8 text-sm outline-none select-none data-highlighted:bg-muted"
].join(" ");

const DropdownMenu = Primitive.Root;
const DropdownMenuTrigger = Primitive.Trigger;
const DropdownMenuRadioGroup = Primitive.RadioGroup;

const keepMenuOpen = (event: Event) => event.preventDefault();

const DropdownMenuContent = (
  props: ComponentProps<typeof Primitive.Content>
) => (
  <Primitive.Portal>
    <Primitive.Content sideOffset={4} className={CONTENT_CLASSES} {...props} />
  </Primitive.Portal>
);

const DropdownMenuLabel = ({ children }: { children: string }) => (
  <Primitive.Label className="px-2 py-1.5 text-xs font-medium">
    {children}
  </Primitive.Label>
);

const DropdownMenuSeparator = () => (
  <Primitive.Separator className="-mx-1 my-1 h-px bg-border" />
);

const DropdownMenuRadioItem = ({
  children,
  ...props
}: ComponentProps<typeof Primitive.RadioItem>) => (
  <Primitive.RadioItem className={RADIO_ITEM_CLASSES} {...props}>
    <span className="absolute left-2 flex size-4 items-center justify-center">
      <Primitive.ItemIndicator>
        <Check className="size-4" aria-hidden />
      </Primitive.ItemIndicator>
    </span>
    {children}
  </Primitive.RadioItem>
);

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  keepMenuOpen
};
