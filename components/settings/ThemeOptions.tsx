import type { FC } from "react";
import { ChevronRight } from "lucide-react";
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

const triggerClassName = "flex h-8 cursor-default items-center justify-between gap-6 rounded-md px-2 text-sm text-foreground outline-none select-none data-[highlighted]:bg-muted data-[state=open]:bg-muted pointer-coarse:h-11";
const contentClassName = "z-50 min-w-48 rounded-lg border border-border bg-card p-1 text-foreground shadow-md";

// One row, "Theme  Default ● ● ● ›", opening the themes beside the menu, so the
// Settings menu stays short.
const ThemeOptions: FC = () => {
  const { themeId, setThemeId } = useTheme();
  const current = themes.find((theme) => theme.id === themeId);
  return (
    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger className={triggerClassName}>
        Theme
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {current?.label}
          {current && <ThemeSwatches theme={current} />}
          <ChevronRight className="size-3.5" aria-hidden />
        </span>
      </DropdownMenu.SubTrigger>
      <DropdownMenu.Portal>
        <DropdownMenu.SubContent className={contentClassName} sideOffset={4}>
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
        </DropdownMenu.SubContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Sub>
  );
};

export default ThemeOptions;
