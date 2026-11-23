import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  keepMenuOpen
} from "@/components/ui/dropdownMenu";
import { THEMES, type Theme } from "@/lib/theme/themes";
import { parseThemeId } from "@/lib/theme/themeSettings";
import { setThemeId } from "@/lib/theme/themeStore";
import { useThemeId } from "./useThemeSettings";

const chooseTheme = (value: string) => setThemeId(parseThemeId(value));

const Swatch = ({ color }: { color: string }) => (
  <span
    className="size-3 rounded-full border border-border"
    style={{ backgroundColor: color }}
  />
);

const ThemeSwatches = ({ theme }: { theme: Theme }) => (
  <span className="flex gap-1" aria-hidden>
    <Swatch color={theme.light.background} />
    <Swatch color={theme.dark.background} />
    <Swatch color={theme.light.primary} />
  </span>
);

const ThemeOptions = () => {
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
