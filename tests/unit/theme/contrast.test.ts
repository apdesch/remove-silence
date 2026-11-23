import { describe, expect, it } from "vitest";
import contrastRatio from "@/lib/theme/contrast";
import { THEMES, type ThemeColors } from "@/lib/theme/themes";

type Pair = Readonly<{
  text: keyof ThemeColors;
  surface: keyof ThemeColors;
  minimum: number;
}>;

const TEXT = 4.5;
const GRAPHICS = 3;
const REQUIRED_PAIRS: readonly Pair[] = [
  {
    text: "foreground",
    surface: "background",
    minimum: TEXT
  },
  {
    text: "foreground",
    surface: "card",
    minimum: TEXT
  },
  {
    text: "mutedForeground",
    surface: "background",
    minimum: TEXT
  },
  {
    text: "mutedForeground",
    surface: "card",
    minimum: TEXT
  },
  {
    text: "primaryForeground",
    surface: "primary",
    minimum: TEXT
  },
  {
    text: "wave",
    surface: "background",
    minimum: GRAPHICS
  },
  {
    text: "silence",
    surface: "background",
    minimum: GRAPHICS
  }
];

const failures = THEMES.flatMap((theme) => {
  return (["light", "dark"] as const).flatMap((mode) => {
    const colors = theme[mode];
    return REQUIRED_PAIRS.flatMap(({ text, surface, minimum }) => {
      const ratio = contrastRatio(colors[text], colors[surface]) ?? 0;
      if (ratio >= minimum) return [];
      return [`${theme.id} ${mode}: ${text} on ${surface} ${ratio.toFixed(2)}`];
    });
  });
});

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("returns null for colors it can't read", () => {
    expect(contrastRatio("red", "#ffffff")).toBeNull();
  });
});

describe("every theme meets WCAG contrast", () => {
  it("in light and dark", () => {
    expect(failures).toEqual([]);
  });
});
