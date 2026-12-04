"use client";

import * as Dialog from "@radix-ui/react-dialog";

import type { FC, ReactNode } from "react";

import useSheetDrag from "./useSheetDrag";

type BottomSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The button that opens it; it becomes the dialog's trigger.
  trigger: ReactNode;
  children: ReactNode;
};

const contentClassName = "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-border bg-card px-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-foreground shadow-lg outline-none";
// The bar is small; the strip around it is what the finger grabs.
const grabStripClassName = "flex h-6 shrink-0 cursor-grab touch-none items-center justify-center";
const grabBarClassName = "h-1 w-9 rounded-full bg-border";

// Focus lands on the sheet itself, not its first button, so opening it
// by touch doesn't light up a focus ring on ✕.
const focusSheet = (event: Event) => {
  event.preventDefault();
  const sheet = event.currentTarget;
  if (sheet instanceof HTMLElement) sheet.focus();
};

// A sheet from the bottom of a phone's screen (DESIGN_SPEC §4). ✕, Esc, a
// tap on the dimmed page or a drag down on the grab bar closes it.
const BottomSheet: FC<BottomSheetProps> = ({
  open,
  onOpenChange,
  trigger,
  children,
}) => {
  const drag = useSheetDrag(() => onOpenChange(false));
  const transition = drag.isDragging ? "none" : "translate 200ms ease-out";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content
          className={contentClassName}
          style={{ translate: `0 ${drag.offset}px`, transition }}
          aria-describedby={undefined}
          onOpenAutoFocus={focusSheet}
        >
          <div
            data-sheet-grab
            className={grabStripClassName}
            aria-hidden
            {...drag.handlers}
          >
            <div className={grabBarClassName} />
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default BottomSheet;
