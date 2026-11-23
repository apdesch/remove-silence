import type { FC } from "react";
import * as Primitive from "@radix-ui/react-dropdown-menu";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  DropdownMenuRadioGroup,
  keepMenuOpen
} from "@/components/ui/dropdownMenu";
import { parseAppearance } from "@/lib/theme/themeSettings";
import { setAppearance } from "@/lib/theme/themeStore";
import { useAppearance } from "./useThemeSettings";

const appearanceOptions = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon }
] as const;

type SegmentProps = { option: (typeof appearanceOptions)[number] };

const segmentClassName = "flex cursor-default items-center justify-center gap-1.5 rounded-md px-2 py-1 text-sm outline-none select-none data-highlighted:ring-2 data-highlighted:ring-ring data-[state=checked]:bg-card data-[state=checked]:shadow-sm";

const chooseAppearance = (value: string) => {
  setAppearance(parseAppearance(value));
};

const Segment: FC<SegmentProps> = ({ option }) => (
  <Primitive.RadioItem
    value={option.value}
    onSelect={keepMenuOpen}
    className={segmentClassName}
  >
    <option.Icon className="size-4" aria-hidden />
    {option.label}
  </Primitive.RadioItem>
);

const AppearanceSegments: FC = () => {
  const appearance = useAppearance();
  return (
    <DropdownMenuRadioGroup
      value={appearance}
      onValueChange={chooseAppearance}
      className="mx-1 grid grid-cols-3 gap-1 rounded-md bg-muted p-1"
    >
      {appearanceOptions.map((option) => (
        <Segment key={option.value} option={option} />
      ))}
    </DropdownMenuRadioGroup>
  );
};

export default AppearanceSegments;
