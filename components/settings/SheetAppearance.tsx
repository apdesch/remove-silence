import type { FC } from "react";

import useTheme from "@/components/theme/useTheme";
import SheetHeading from "@/components/ui/SheetHeading";

import appearanceOptions from "./appearanceOptions";

const segmentClassName = "flex h-9 items-center justify-center gap-1.5 rounded-md text-sm outline-none select-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:bg-card aria-checked:shadow-sm";

// System, Light or Dark as one segmented control, like the menu's.
const SheetAppearance: FC = () => {
  const { appearance, setAppearance } = useTheme();
  return (
    <>
      <SheetHeading id="sheet-appearance">Appearance</SheetHeading>
      <div
        role="radiogroup"
        aria-labelledby="sheet-appearance"
        className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
      >
        {appearanceOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={appearance === option.value}
            onClick={() => setAppearance(option.value)}
            className={segmentClassName}
          >
            <option.Icon className="size-4" aria-hidden />
            {option.label}
          </button>
        ))}
      </div>
    </>
  );
};

export default SheetAppearance;
