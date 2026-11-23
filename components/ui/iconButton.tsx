"use client";

import type { ComponentProps, FC } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";

type IconButtonProps = ComponentProps<"button"> & { label: string };

const buttonClassName = "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 pointer-coarse:size-11";
const tooltipClassName = "z-50 rounded-md bg-foreground px-2 py-1 text-xs text-background shadow-md";

const IconButton: FC<IconButtonProps> = ({ label, children, ...props }) => (
  <Tooltip.Root>
    <Tooltip.Trigger asChild>
      <button
        type="button"
        aria-label={label}
        className={buttonClassName}
        {...props}
      >
        {children}
      </button>
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content sideOffset={6} className={tooltipClassName}>
        {label}
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
);

const IconButtonProvider = Tooltip.Provider;

export { IconButton, IconButtonProvider };
