"use client";

import { useState, type FC } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import filterShortcuts from "@/lib/shortcuts/filterShortcuts";
import shortcutCatalog from "@/lib/shortcuts/shortcutCatalog";
import ShortcutRow from "./ShortcutRow";
import useKeymap from "./useKeymap";

type ShortcutEditorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// A centred dialog, and a full-screen sheet on phones (DESIGN_SPEC §12).
const contentClassName = "fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[min(36rem,92vw)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg border border-border bg-card p-5 shadow-lg max-sm:inset-0 max-sm:max-h-none max-sm:w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none";
const searchClassName = "h-8 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";
const doneClassName = "rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-3";

const ShortcutEditor: FC<ShortcutEditorProps> = ({ open, onOpenChange }) => {
  const [query, setQuery] = useState("");
  const { keymap } = useKeymap();
  const sections = filterShortcuts(shortcutCatalog, keymap, query);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/30" />
        <Dialog.Content data-shortcut-editor className={contentClassName}>
          <Dialog.Title className="text-base font-semibold text-foreground">
            Keyboard shortcuts
          </Dialog.Title>
          <input
            type="search"
            aria-label="Search shortcuts"
            placeholder="Search actions or keys"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={searchClassName}
          />
          <div className="min-h-0 flex-1 overflow-y-auto">
            {sections.map((section) => (
              <section key={section.group} aria-label={section.group}>
                <h3 className="pt-3 pb-1 text-xs font-medium text-muted-foreground">
                  {section.group}
                </h3>
                <ul>
                  {section.shortcuts.map((shortcut) => (
                    <ShortcutRow
                      key={shortcut.action}
                      name={shortcut.name}
                      combos={keymap[shortcut.action]}
                    />
                  ))}
                </ul>
              </section>
            ))}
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
