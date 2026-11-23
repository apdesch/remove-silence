import { describe, expect, it } from "vitest";
import contrastRatio from "@/lib/theme/contrastRatio";
import themes, { type ThemeColors } from "@/lib/theme/themes";

type Pair = Readonly<{
  text: keyof ThemeColors;
  surface: keyof ThemeColors;
  minimum: number;
}>;

const textContrastMinimum = 4.5;
const graphics = 3;
const requiredPairs: readonly Pair[] = [
  {
    text: "foreground",
    surface: "background",
    minimum: textContrastMinimum,
  },
  {
    text: "foreground",
    surface: "card",
    minimum: textContrastMinimum,
  },
  {
    text: "mutedForeground",
    surface: "background",
    minimum: textContrastMinimum,
  },
  {
    text: "mutedForeground",
    surface: "card",
    minimum: textContrastMinimum,
  },
  {
    text: "primaryForeground",
    surface: "primary",
    minimum: textContrastMinimum,
  },
  {
    text: "wave",
    surface: "background",
    minimum: graphics,
  },
  {
    text: "silence",
    surface: "background",
    minimum: graphics,
  },
];

const failures = themes.flatMap((theme) => {
  return (["light", "dark"] as const).flatMap((mode) => {
    const colors = theme[mode];
    return requiredPairs.flatMap(({ text, surface, minimum }) => {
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
