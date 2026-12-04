import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, X } from "lucide-react";

import type { FC } from "react";

type SheetHeaderProps = {
  title: string;
  closeLabel: string;
  // Set on a sheet's inner page: the title becomes a way back.
  onBack?: () => void;
};

const titleClassName = "px-2 text-[17px] font-semibold";
const backClassName = "flex h-11 items-center gap-1 rounded-md pr-2 text-[17px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring";
const closeClassName = "inline-flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-muted";

// A bottom sheet's top row: its title, or `‹ Title` on an inner page, and ✕.
const SheetHeader: FC<SheetHeaderProps> = ({ title, closeLabel, onBack }) => (
  <div className="flex h-11 shrink-0 items-center justify-between">
    {!onBack && <Dialog.Title className={titleClassName}>{title}</Dialog.Title>}
    {onBack && (
      <button type="button" onClick={onBack} className={backClassName}>
        <ChevronLeft className="size-5" aria-hidden />
        <Dialog.Title asChild>
          <span>{title}</span>
        </Dialog.Title>
      </button>
    )}
    <Dialog.Close className={closeClassName} aria-label={closeLabel}>
      <X className="size-5" aria-hidden />
    </Dialog.Close>
  </div>
);

export default SheetHeader;
