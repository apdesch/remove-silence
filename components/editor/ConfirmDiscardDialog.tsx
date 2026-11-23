"use client";

import type { FC } from "react";
import * as Dialog from "@radix-ui/react-dialog";

type ConfirmDiscardDialogProps = {
  title: string | null;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const contentClassName = "fixed top-1/2 left-1/2 z-50 grid w-[min(24rem,90vw)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border border-border bg-card p-5 shadow-lg";
const cancelClassName = "rounded-md border border-border px-3 py-1.5 text-sm text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-3";
const confirmClassName = "rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-3";

// Shown before closing or replacing a file that has edits.
const ConfirmDiscardDialog: FC<ConfirmDiscardDialogProps> = ({
  title,
  confirmLabel,
  onConfirm,
  onCancel,
}) => (
  <Dialog.Root
    open={title !== null}
    onOpenChange={(open) => !open && onCancel()}
  >
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30" />
      <Dialog.Content className={contentClassName}>
        <Dialog.Title className="text-base font-semibold text-foreground">
          {title}
        </Dialog.Title>
        <Dialog.Description className="text-sm text-muted-foreground">
          Your edits to the silences will be lost.
        </Dialog.Description>
        <div className="flex justify-end gap-2">
          <Dialog.Close className={cancelClassName}>
            Cancel
          </Dialog.Close>
          <button
            type="button"
            onClick={onConfirm}
            className={confirmClassName}
          >
            {confirmLabel}
          </button>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);

export default ConfirmDiscardDialog;
