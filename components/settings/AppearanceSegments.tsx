import type { FC } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import keepMenuOpen from "@/components/ui/keepMenuOpen";
import useTheme from "@/components/theme/useTheme";
import type { Appearance } from "@/lib/theme/appearances";
import parseAppearance from "@/lib/theme/parseAppearance";

type AppearanceOption = { value: Appearance; label: string; Icon: LucideIcon };

const appearanceOptions: readonly AppearanceOption[] = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
];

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
      className="mx-1 grid grid-cols-3 gap-1 rounded-md bg-muted p-1"
    >
      {appearanceOptions.map((option) => (
        <Segment key={option.value} option={option} />
      ))}
    </DropdownMenu.RadioGroup>
  );
};

export default AppearanceSegments;
