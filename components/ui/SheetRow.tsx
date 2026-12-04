import { Check } from "lucide-react";

import type { FC, ReactNode } from "react";

type SheetRowProps = {
  role: "radio" | "checkbox";
  isChecked: boolean;
  onPress: () => void;
  children: ReactNode;
};

const rowClassName = "flex min-h-11 w-full items-center gap-3 rounded-md px-2 py-2 text-left text-[15px] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted";

// One choice in the Settings sheet: a 44 px row with a check when it's on,
// announced as a radio or checkbox like its menu twin on larger screens.
const SheetRow: FC<SheetRowProps> = ({
  role,
  isChecked,
  onPress,
  children,
}) => (
  <button
    type="button"
    role={role}
    aria-checked={isChecked}
    onClick={onPress}
    className={rowClassName}
  >
    <span className="flex size-4 shrink-0 items-center justify-center">
      {isChecked && <Check className="size-4" aria-hidden />}
    </span>
    {children}
  </button>
);

export default SheetRow;
