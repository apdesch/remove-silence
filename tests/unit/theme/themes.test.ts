import { describe, expect, it } from "vitest";

import type { ThemeColors } from "@/lib/theme/themes";

import themes from "@/lib/theme/themes";

// WCAG contrast between two hex colors; only these tests need it.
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

// Hue in degrees, or null for grays (low saturation), which always read as
// different from a colored accent.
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

describe("waveform progress colors", () => {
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

// How each kind of color blindness sees a color, as a matrix in linear RGB
// (Machado, Oliveira and Fernandes 2009, full severity).
const visions: Readonly<Record<string, readonly (readonly number[])[]>> = {
  "normal vision": [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protanopia: [
    [0.152_286, 1.052_583, -0.204_868],
    [0.114_503, 0.786_281, 0.099_216],
    [-0.003_882, -0.048_116, 1.051_998],
  ],
  deuteranopia: [
    [0.367_322, 0.860_646, -0.227_968],
    [0.280_085, 0.672_501, 0.047_413],
    [-0.011_82, 0.042_94, 0.968_881],
  ],
  tritanopia: [
    [1.255_528, -0.076_749, -0.178_779],
    [-0.078_411, 0.930_809, 0.147_602],
    [0.004_733, 0.691_367, 0.303_9],
  ],
};

type Channels = readonly number[];

const simulate = (channels: Channels, matrix: readonly Channels[]) => {
  const linear = channels.map((channel) => toLinear(channel * 255));
  return matrix.map((row) => {
    const value = row.reduce((sum, weight, index) => {
      return sum + weight * (linear[index] ?? 0);
    }, 0);
    return Math.min(1, Math.max(0, value));
  });
};

const oklabLightness = ([red = 0, green = 0, blue = 0]: Channels) => {
  const long = Math.cbrt(
    0.412_221 * red + 0.536_333 * green + 0.051_446 * blue,
  );
  const medium = Math.cbrt(
    0.211_903 * red + 0.680_7 * green + 0.107_397 * blue,
  );
  const short = Math.cbrt(
    0.088_302 * red + 0.281_719 * green + 0.629_979 * blue,
  );
  return 0.210_454 * long + 0.793_618 * medium - 0.004_072 * short;
};

// The smallest lightness gap between two colors across every vision.
const worstLightnessGap = (first: Channels, second: Channels) => {
  return Math.min(...Object.values(visions).map((matrix) => {
    const firstLightness = oklabLightness(simulate(first, matrix));
    return Math.abs(firstLightness - oklabLightness(simulate(second, matrix)));
  }));
};

// globals.css tints a silence with 16% of its color over the card.
const silenceFill = (colors: ThemeColors) => {
  const silence = readChannels(colors.silence);
  return readChannels(colors.card).map((channel, index) => {
    return (silence[index] ?? 0) * 0.16 + channel * 0.84;
  });
};

type LightnessPair = Readonly<{
  name: string;
  minimum: number;
  colors: (colors: ThemeColors) => readonly Channels[];
}>;

const lightnessPairs: readonly LightnessPair[] = [
  {
    name: "speech and silent waveform",
    minimum: 0.15,
    colors: (colors) => [colors.wave, colors.waveSilent].map(readChannels),
  },
  {
    name: "silence edge and fill",
    minimum: 0.12,
    colors: (colors) => [readChannels(colors.silence), silenceFill(colors)],
  },
  {
    name: "selection ring and lane",
    minimum: 0.15,
    colors: (colors) => [colors.ring, colors.card].map(readChannels),
  },
  {
    name: "selection ring and silence fill",
    minimum: 0.15,
    colors: (colors) => [readChannels(colors.ring), silenceFill(colors)],
  },
  // Only just visible: the edges and the pale waveform carry the meaning.
  {
    name: "silence fill and lane",
    minimum: 0.02,
    colors: (colors) => [silenceFill(colors), readChannels(colors.card)],
  },
];

describe("worstLightnessGap", () => {
  it("is the full scale between black and white", () => {
    expect(worstLightnessGap([0, 0, 0], [1, 1, 1])).toBeCloseTo(1, 3);
  });

});

describe("simulate", () => {
  const redLightness = (vision: string) => {
    return oklabLightness(simulate([1, 0, 0], visions[vision] ?? []));
  };

  it("leaves colors alone with normal vision", () => {
    expect(redLightness("normal vision")).toBeCloseTo(0.628, 3);
  });

  it("darkens red for someone who can't see red", () => {
    expect(redLightness("protanopia")).toBeCloseTo(0.484, 3);
  });
});

describe("every theme reads without relying on hue", () => {
  for (const theme of themes) {
    for (const mode of modes) {
      for (const { name, minimum, colors } of lightnessPairs) {
        it(`${theme.id} ${mode}: ${name}`, () => {
          const [first = [], second = []] = colors(theme[mode]);
          const gap = worstLightnessGap(first, second);
          expect(gap).toBeGreaterThanOrEqual(minimum);
        });
      }
    }
  }
});
