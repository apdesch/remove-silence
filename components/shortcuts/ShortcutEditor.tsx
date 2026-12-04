"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";

import type { FC } from "react";

import filterShortcuts from "@/lib/shortcuts/filterShortcuts";
import shortcutCatalog from "@/lib/shortcuts/shortcutCatalog";

import InlineAlert from "@/components/ui/InlineAlert";

import ShortcutSections from "./ShortcutSections";
import useKeymap from "./useKeymap";
import useRecording from "./useRecording";

type ShortcutEditorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Recording needs a hardware keyboard; touch-only devices get the list.
// The page is also prerendered on the server, where there's no window.
const isTouchOnly = () => {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(hover: none) and (pointer: coarse)").matches;
};

// A centered dialog, and a full-screen sheet on phones (DESIGN_SPEC §12).
const contentClassName = "fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[min(36rem,92vw)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg border border-border bg-card p-5 shadow-lg max-sm:inset-0 max-sm:max-h-none max-sm:w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none";
const searchClassName = "h-8 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";
const resetAllClassName = "h-8 shrink-0 rounded-md border border-border px-3 text-sm text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 pointer-coarse:h-11";
const doneClassName = "rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-3";

const ShortcutEditor: FC<ShortcutEditorProps> = ({ open, onOpenChange }) => {
  const [query, setQuery] = useState("");
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const store = useKeymap();
  const recorder = useRecording(store);
  const sections = filterShortcuts(shortcutCatalog, store.keymap, query);
  const hasChanges = Object.keys(store.overrides).length > 0;
  const canRecord = !isTouchOnly();
  const recordingName = shortcutCatalog
    .flatMap((section) => section.shortcuts)
    .find((shortcut) => shortcut.action === recorder.recording?.action)?.name;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30" />
        <Dialog.Content
          data-shortcut-editor
          className={contentClassName}
          onEscapeKeyDown={(event) => {
            if (recorder.recording) event.preventDefault();
          }}
        >
          <Dialog.Title className="text-base font-semibold text-foreground">
            Keyboard shortcuts
          </Dialog.Title>
          <div className="flex gap-2">
            <input
              type="search"
              aria-label="Search shortcuts"
              placeholder="Search actions or keys"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={searchClassName}
            />
            <button
              type="button"
              disabled={!hasChanges}
              onClick={() => setIsConfirmingReset(true)}
              className={resetAllClassName}
            >
              Reset all
            </button>
          </div>
          {isConfirmingReset && (
            <InlineAlert
              message="Reset every shortcut to its default?"
              confirmLabel="Reset all"
              onConfirm={() => {
                store.saveOverrides({});
                setIsConfirmingReset(false);
              }}
              onCancel={() => setIsConfirmingReset(false)}
            />
          )}
          {!canRecord && (
            <p className="text-sm text-muted-foreground">
              Changing shortcuts needs a hardware keyboard.
            </p>
          )}
          <p aria-live="polite" className="sr-only">
            {recordingName && (
              <>
                Recording shortcut for {recordingName}. Press keys, Escape to
                cancel.
              </>
            )}
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ShortcutSections
              sections={sections}
              store={store}
              recorder={recorder}
              canRecord={canRecord}
            />
            {sections.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No shortcuts match “{query.trim()}”.
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-4">
            <Dialog.Description className="text-xs text-muted-foreground">
              Tab, Shift+Tab and Esc are built in and can’t be changed.
            </Dialog.Description>
            <Dialog.Close className={doneClassName}>Done</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default ShortcutEditor;
