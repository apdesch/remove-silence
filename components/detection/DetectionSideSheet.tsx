"use client";

import type { FC, ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import IconButton from "@/components/ui/IconButton";

type DetectionSideSheetProps = { children: ReactNode };

const contentClassName = "fixed inset-y-0 right-0 z-50 flex w-80 max-w-[85vw] flex-col gap-4 overflow-y-auto border-l border-border bg-card p-4 shadow-lg";

// Tablets: the Detection column becomes a sheet from the right, opened from
// the header. The page behind stays visible but inert while it's open.
const DetectionSideSheet: FC<DetectionSideSheetProps> = ({ children }) => (
  <Dialog.Root>
    <Dialog.Trigger asChild>
      <IconButton label="Detection settings">
        <SlidersHorizontal className="size-4" />
      </IconButton>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30" />
      <Dialog.Content className={contentClassName} aria-describedby={undefined}>
        <div className="flex items-center justify-between">
          <Dialog.Title className="text-sm font-semibold text-foreground">
            Detection
          </Dialog.Title>
          <Dialog.Close asChild>
            <IconButton label="Close">
              <X className="size-4" />
            </IconButton>
          </Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

export default DetectionSideSheet;
