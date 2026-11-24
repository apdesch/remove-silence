import { describe, expect, it } from "vitest";
import themes from "@/lib/theme/themes";

// WCAG contrast between two hex colours; only these tests need it.
const hexPattern = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

const toLinear = (channel: number) => {
  const value = channel / 255;
  if (value <= 0.04045) return value / 12.92;
  return ((value + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = (hex: string) => {
  const match = hexPattern.exec(hex);
  if (!match) return null;
  const [red = 0, green = 0, blue = 0] = match.slice(1).map((pair) => {
    return toLinear(Number.parseInt(pair, 16));
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrastRatio = (first: string, second: string) => {
  const firstLuminance = relativeLuminance(first);
  const secondLuminance = relativeLuminance(second);
  if (firstLuminance === null || secondLuminance === null) return null;
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
};

const modes: readonly ("light" | "dark")[] = ["light", "dark"];

type ColorName =
  | "background"
  | "card"
  | "foreground"
  | "mutedForeground"
  | "primary"
  | "primaryForeground"
  | "wave"
  | "silence";
type Pair = Readonly<{
  text: ColorName;
  surface: ColorName;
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
  return modes.flatMap((mode) => {
    const colors = theme[mode];
    return requiredPairs.flatMap(({ text, surface, minimum }) => {
      const textColor = colors[text] ?? "";
      const surfaceColor = colors[surface] ?? "";
      const ratio = contrastRatio(textColor, surfaceColor) ?? 0;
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

const readChannels = (hex: string) => {
  return [1, 3, 5].map((start) => {
    return Number.parseInt(hex.slice(start, start + 2), 16) / 255;
  });
};

// Hue in degrees, or null for greys (low saturation), which always read as
// different from a coloured accent.
const readHue = (hex: string) => {
  const [red = 0, green = 0, blue = 0] = readChannels(hex);
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const lightness = (maximum + minimum) / 2;
  const spread = maximum - minimum;
  const saturation = spread / (1 - Math.abs(2 * lightness - 1) || 1);
  if (saturation < 0.2) return null;
  if (maximum === red) return (((green - blue) / spread) * 60 + 360) % 360;
  if (maximum === green) return ((blue - red) / spread + 2) * 60;
  return ((red - green) / spread + 4) * 60;
};

const areDistinct = (first: string, second: string) => {
  const firstHue = readHue(first);
  const secondHue = readHue(second);
  if (firstHue === null || secondHue === null) return firstHue !== secondHue;
  const hueGap = Math.abs(firstHue - secondHue);
  const isOtherHue = Math.min(hueGap, 360 - hueGap) >= 30;
  return isOtherHue || (contrastRatio(first, second) ?? 0) >= 1.5;
};

describe("waveform progress colours", () => {
  for (const theme of themes) {
    for (const mode of modes) {
      const colors = theme[mode];
      const unplayed = colors.waveUnplayed ?? colors.wave;

      it(`${theme.id} ${mode}: unplayed and played look different`, () => {
        expect(areDistinct(unplayed, colors.primary)).toBe(true);
      });

      it(`${theme.id} ${mode}: unplayed bars show on the stage`, () => {
        const ratio = contrastRatio(unplayed, colors.muted) ?? 0;
        expect(ratio).toBeGreaterThanOrEqual(3);
      });
    }
  }
});
