"use client";

import * as Dialog from "@radix-ui/react-dialog";

import type { ChangeEvent, FC } from "react";

type NoAudioDialogProps = {
  isOpen: boolean;
  onFile: (file: File) => void;
  onClose: () => void;
};

const contentClassName = "fixed top-1/2 left-1/2 z-50 grid w-[min(24rem,90vw)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border border-border bg-card p-5 shadow-lg";
const closeClassName = "rounded-md border border-border px-3 py-1.5 text-sm text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-3";
const chooseClassName = "cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 pointer-coarse:py-3";

// Slow-motion modes (Sony S&Q and others) record no sound, the usual
// reason a video arrives without any.
const NoAudioDialog: FC<NoAudioDialogProps> = ({ isOpen, onFile, onClose }) => {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFile(file);
  };
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30" />
        <Dialog.Content className={contentClassName}>
          <Dialog.Title className="text-base font-semibold text-foreground">
            This video has no sound
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            There’s nothing to find silences in. Slow-motion clips often record
            no sound.
          </Dialog.Description>
          <div className="flex justify-end gap-2">
            <Dialog.Close className={closeClassName}>Close</Dialog.Close>
            <label className={chooseClassName}>
              Choose another file
              <input
                type="file"
                accept="audio/*,video/*,.braw,.r3d"
                className="sr-only"
                onChange={handleChange}
              />
            </label>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default NoAudioDialog;
