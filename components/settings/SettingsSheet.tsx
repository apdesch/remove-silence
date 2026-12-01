"use client";

import { useContext, useState, type FC } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import GearButton from "./GearButton";
import SheetHeader from "./SheetHeader";
import SheetMainPage, { type SheetPage } from "./SheetMainPage";
import SheetThemeList from "./SheetThemeList";

const grabClassName = "mx-auto mb-1 h-1 w-9 shrink-0 rounded-full bg-border";
const contentClassName = "fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-border bg-card px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-foreground shadow-lg outline-none";

// Focus lands on the sheet itself, not its first button, so opening it
// by touch doesn't light up a focus ring on ✕.
const focusSheet = (event: Event) => {
  event.preventDefault();
  const sheet = event.currentTarget;
  if (sheet instanceof HTMLElement) sheet.focus();
};

// Settings on a phone (DESIGN_SPEC §4): a sheet from the bottom with the
// menu's choices as 44 px rows. Theme opens its list in place, so nothing
// opens beside the sheet and off the screen. ✕, Esc or a tap on the dimmed
// page closes it.
const SettingsSheet: FC = () => {
  const openShortcuts = useContext(OpenShortcutsContext);
  const [isOpen, setIsOpen] = useState(false);
  const [page, setPage] = useState<SheetPage>("main");
  const changeOpen = (open: boolean) => {
    setIsOpen(open);
    setPage("main");
  };
  const showShortcuts = () => {
    changeOpen(false);
    openShortcuts();
  };
  return (
    <Dialog.Root open={isOpen} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <GearButton />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content
          className={contentClassName}
          aria-describedby={undefined}
          onOpenAutoFocus={focusSheet}
        >
          <div className={grabClassName} />
          <SheetHeader page={page} onPage={setPage} />
          <div className="min-h-0 overflow-y-auto pb-1">
            {page === "main" && (
              <SheetMainPage onPage={setPage} onShortcuts={showShortcuts} />
            )}
            {page === "theme" && <SheetThemeList />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default SettingsSheet;
