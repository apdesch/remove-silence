import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import type { FC } from "react";
import type { AppearanceOption } from "./appearanceOptions";

import parseAppearance from "@/lib/theme/parseAppearance";

import useTheme from "@/components/theme/useTheme";
import keepMenuOpen from "@/components/ui/keepMenuOpen";

import appearanceOptions from "./appearanceOptions";

type SegmentProps = { option: AppearanceOption };

const segmentClassName = "flex cursor-default items-center justify-center gap-1.5 rounded-md px-2 py-1 text-sm outline-none select-none data-highlighted:ring-2 data-highlighted:ring-ring data-[state=checked]:bg-card data-[state=checked]:shadow-sm";

const Segment: FC<SegmentProps> = ({ option }) => (
  <DropdownMenu.RadioItem
    value={option.value}
    onSelect={keepMenuOpen}
    className={segmentClassName}
  >
    <option.Icon className="size-4" aria-hidden />
    {option.label}
  </DropdownMenu.RadioItem>
);

const AppearanceSegments: FC = () => {
  const { appearance, setAppearance } = useTheme();
  return (
    <DropdownMenu.RadioGroup
      value={appearance}
      onValueChange={(value) => setAppearance(parseAppearance(value))}
      className="mb-1 grid grid-cols-3 gap-1 rounded-md bg-muted p-1"
    >
      {appearanceOptions.map((option) => (
        <Segment key={option.value} option={option} />
      ))}
    </DropdownMenu.RadioGroup>
  );
};

export default AppearanceSegments;
