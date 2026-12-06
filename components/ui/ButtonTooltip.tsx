"use client";

import * as Tooltip from "@radix-ui/react-tooltip";

import type { FC, FocusEvent, ReactElement } from "react";

type ButtonTooltipProps = { label: string; children: ReactElement };

const handBackSources = '[role="menu"], [role="dialog"]';
const tooltipClassName = "z-50 rounded-md bg-foreground px-2 py-1 text-xs text-background shadow-md";

// A menu or popover hands focus back to its button as it closes, from an
// element already gone (or still inside it); that focus opens no tooltip,
// so choosing with the mouse never leaves one up. Tabbing to it still does.
// (:focus-visible can't tell: browsers count the hand-back as keyboard.)
const skipHandedBackFocus = (event: FocusEvent<HTMLElement>) => {
  const from = event.relatedTarget;
  const isHandBack = !from || from.closest(handBackSources) !== null;
  if (isHandBack) event.preventDefault();
};

// The tooltip every icon-only or terse button shows on hover and focus.
const ButtonTooltip: FC<ButtonTooltipProps> = ({ label, children }) => (
  <Tooltip.Root>
    <Tooltip.Trigger asChild onFocus={skipHandedBackFocus}>
      {children}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content sideOffset={6} className={tooltipClassName}>
        {label}
      </Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
);

export default ButtonTooltip;
