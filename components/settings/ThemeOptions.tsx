import type { FC } from "react";
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  keepMenuOpen
} from "@/components/ui/dropdownMenu";
import { THEMES, type Theme } from "@/lib/theme/themes";
import { parseThemeId } from "@/lib/theme/themeSettings";
import { setThemeId } from "@/lib/theme/themeStore";
import { useThemeId } from "./useThemeSettings";

type SwatchProps = { color: string };
type ThemeSwatchesProps = { theme: Theme };

const chooseTheme = (value: string) => setThemeId(parseThemeId(value));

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
  const themeId = useThemeId();
  return (
    <DropdownMenuRadioGroup value={themeId} onValueChange={chooseTheme}>
      {THEMES.map((theme) => (
        <DropdownMenuRadioItem
          key={theme.id}
          value={theme.id}
          onSelect={keepMenuOpen}
        >
          <span className="flex-1">{theme.label}</span>
          <ThemeSwatches theme={theme} />
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
};

export default ThemeOptions;
