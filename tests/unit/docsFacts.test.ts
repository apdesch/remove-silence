import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import type { ThemeColors } from "@/lib/theme/themes";

import defaultKeymap from "@/lib/shortcuts/defaultKeymap";
import themes from "@/lib/theme/themes";

// Facts the docs repeat from the code. A feature whose doc lists shortcuts,
// colors, limits or presets adds its own check here.
const readText = (path: string) => readFileSync(path, "utf8");
const designSpec = readText("docs/DESIGN_SPEC.md");

const readSection = (number: number) => {
  const [, rest = ""] = designSpec.split(`\n## ${number}. `);
  return rest.split("\n## ")[0] ?? "";
};

const readRows = (section: string) => {
  const lines = section.split("\n").filter((line) => line.startsWith("| "));
  return lines.map((line) => line.slice(1, -1).split("|"));
};

const keySymbols: Readonly<Record<string, string>> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  BracketLeft: "[",
  BracketRight: "]",
  Equal: "=",
  Minus: "−",
  Mod: "Ctrl",
};

const writeCombo = (combo: string) => {
  if (combo === "Shift+Slash") return "?";
  const keys = combo.split("+").map((key) => keySymbols[key] ?? key);
  return keys.join("+");
};

// Keys that work without being in the keymap.
const builtInKeys = ["Tab", "Shift+Tab", "Esc", "Alt + any nudge"];

const defaultTheme = themes.find(({ id }) => id === "default");

const readTokenColors = (tokens: string, colors: ThemeColors) => {
  const names = [...tokens.matchAll(/`--([a-z-]+)`/g)].map((match) => {
    return (match[1] ?? "").replace(/-([a-z])/g, (_, letter: string) => {
      return letter.toUpperCase();
    });
  });
  const values = new Map(Object.entries(colors));
  return names.map((name) => values.get(name));
};

const findWrongColors = (variant: "light" | "dark") => {
  const colors = defaultTheme?.[variant];
  if (!colors) return [`No ${variant} colors`];
  return readRows(readSection(2)).flatMap(([tokens = "", light, dark]) => {
    const cell = (variant === "light" ? light : dark) ?? "";
    const used = readTokenColors(tokens, colors);
    const listed = cell.match(/#[0-9a-f]{6}/g) ?? [];
    return listed.filter((hex) => !used.includes(hex));
  });
};

describe("facts the docs share with the code", () => {
  it("lists exactly the default shortcuts", () => {
    const rows = readRows(readSection(11)).slice(1);
    const listed = rows.flatMap(([, keys = ""]) => keys.trim().split(" / "));
    const documented = listed.filter((key) => !builtInKeys.includes(key));
    const used = Object.values(defaultKeymap).flat().map(writeCombo);
    expect(documented.toSorted()).toEqual(used.toSorted());
  });

  it("lists the Default theme's colors", () => {
    expect(findWrongColors("light")).toEqual([]);
    expect(findWrongColors("dark")).toEqual([]);
  });

  it("counts the themes", () => {
    const [, count] = readSection(3).match(/one of (\d+) palette/) ?? [];
    expect(Number(count)).toBe(themes.length);
  });

  it("asks for the same Node.js version everywhere", () => {
    const { engines } = JSON.parse(readText("package.json"));
    const major = engines.node.replace(">=", "");
    const setup = readText(".github/actions/setup/action.yml");
    expect(readText("README.md")).toContain(`Node.js ${major}+`);
    expect(setup).toContain(`node-version: ${major}`);
  });
});
