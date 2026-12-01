import type { FC } from "react";
import { ChevronLeft, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import type { SheetPage } from "./SheetMainPage";

const iconButtonClassName = "inline-flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted";
const backClassName = "flex h-11 items-center gap-1 rounded-md pr-2 text-[17px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring";

type SheetHeaderProps = {
  page: SheetPage;
  onPage: (page: SheetPage) => void;
};

// The main page shows its title; the Theme page swaps it for a way back.
const SheetHeader: FC<SheetHeaderProps> = ({ page, onPage }) => (
  <div className="flex h-11 shrink-0 items-center justify-between">
    {page === "main" && (
      <Dialog.Title className="px-2 text-[17px] font-semibold">
        Settings
      </Dialog.Title>
    )}
    {page === "theme" && (
      <button
        type="button"
        onClick={() => onPage("main")}
        className={backClassName}
      >
        <ChevronLeft className="size-5" aria-hidden />
        <Dialog.Title asChild>
          <span>Theme</span>
        </Dialog.Title>
      </button>
    )}
    <Dialog.Close className={iconButtonClassName} aria-label="Close settings">
      <X className="size-5" aria-hidden />
    </Dialog.Close>
  </div>
);

export default SheetHeader;
