"use client";

import type { ComponentProps, FC } from "react";

import ButtonTooltip from "./ButtonTooltip";

type IconButtonSize = "default" | "small";

type IconButtonProps = ComponentProps<"button"> & {
  label: string;
  size?: IconButtonSize;
};

const buttonClassName = "inline-flex shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90 aria-pressed:hover:text-primary-foreground aria-expanded:bg-primary aria-expanded:text-primary-foreground aria-expanded:hover:bg-primary/90 aria-expanded:hover:text-primary-foreground";

const sizeClassNames = {
  default: "size-8 pointer-coarse:size-11",
  small: "size-7 rounded-[5px] pointer-coarse:size-10",
};

const IconButton: FC<IconButtonProps> = ({
  label,
  size = "default",
  children,
  className = "",
  ...props
}) => (
  <ButtonTooltip label={label}>
    <button
        type="button"
        aria-label={label}
        className={`${buttonClassName} ${sizeClassNames[size]} ${className}`}
        {...props}
      >
        {children}
    </button>
  </ButtonTooltip>
);

export default IconButton;
