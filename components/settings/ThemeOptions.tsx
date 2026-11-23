import type { FC } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import DropdownMenuRadioItem from "@/components/ui/DropdownMenuRadioItem";
import keepMenuOpen from "@/components/ui/keepMenuOpen";
import useTheme from "@/components/theme/useTheme";
import parseThemeId from "@/lib/theme/parseThemeId";
import themes, { type Theme } from "@/lib/theme/themes";

type SwatchProps = { color: string };
type ThemeSwatchesProps = { theme: Theme };

const Swatch: FC<SwatchProps> = ({ color }) => (
  <span
    className="size-3 rounded-full border border-border"
    style={{ backgroundColor: color }}
  />
);

const ThemeSwatches: FC<ThemeSwatchesProps> = ({ theme }) => (
  <span className="flex gap-1" aria-hidden>
    <Swatch color={theme.light.background} />
    <Swatch color={theme.dark.background} />
    <Swatch color={theme.light.primary} />
  </span>
);

const ThemeOptions: FC = () => {
  const { themeId, setThemeId } = useTheme();
  return (
    <DropdownMenu.RadioGroup
      value={themeId}
      onValueChange={(value) => setThemeId(parseThemeId(value))}
    >
      {themes.map((theme) => (
        <DropdownMenuRadioItem
          key={theme.id}
          value={theme.id}
          onSelect={keepMenuOpen}
        >
          <span className="flex-1">{theme.label}</span>
          <ThemeSwatches theme={theme} />
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenu.RadioGroup>
  );
};

export default ThemeOptions;
