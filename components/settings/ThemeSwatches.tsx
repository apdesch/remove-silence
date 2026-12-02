import type { FC } from "react";
import type { Theme } from "@/lib/theme/themes";

type SwatchProps = { color: string };
type ThemeSwatchesProps = { theme: Theme };

const Swatch: FC<SwatchProps> = ({ color }) => (
  <span
    className="size-3 rounded-full border border-border"
    style={{ backgroundColor: color }}
  />
);

// A theme at a glance: its light and dark backgrounds, then its accent.
const ThemeSwatches: FC<ThemeSwatchesProps> = ({ theme }) => (
  <span className="flex gap-1" aria-hidden>
    <Swatch color={theme.light.background} />
    <Swatch color={theme.dark.background} />
    <Swatch color={theme.light.primary} />
  </span>
);

export default ThemeSwatches;
