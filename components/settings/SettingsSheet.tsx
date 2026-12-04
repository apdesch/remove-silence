"use client";

import { useContext, useState } from "react";

import type { FC } from "react";
import type { SheetPage } from "./SheetMainPage";

import OpenShortcutsContext from "@/components/shortcuts/OpenShortcutsContext";
import BottomSheet from "@/components/ui/BottomSheet";
import SheetHeader from "@/components/ui/SheetHeader";

import GearButton from "./GearButton";
import SheetMainPage from "./SheetMainPage";
import SheetThemeList from "./SheetThemeList";

// Settings on a phone (DESIGN_SPEC §4): the menu's choices as 44 px rows in
// a bottom sheet. Theme opens its list in place, so nothing opens beside
// the sheet and off the screen.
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
  const isThemePage = page === "theme";
  return (
    <BottomSheet
      open={isOpen}
      onOpenChange={changeOpen}
      trigger={<GearButton />}
    >
      <SheetHeader
        title={isThemePage ? "Theme" : "Settings"}
        closeLabel="Close settings"
        onBack={isThemePage ? () => setPage("main") : undefined}
      />
      <div className="min-h-0 overflow-y-auto pb-1">
        {!isThemePage && (
          <SheetMainPage onPage={setPage} onShortcuts={showShortcuts} />
        )}
        {isThemePage && <SheetThemeList />}
      </div>
    </BottomSheet>
  );
};

export default SettingsSheet;
