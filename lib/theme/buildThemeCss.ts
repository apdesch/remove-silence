import type { Theme, ThemeColors } from "./themes";

const toCssName = (key: string) => {
  return `--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
};

const declarations = (colors: ThemeColors) => {
  return Object.entries(colors)
    .map(([key, value]) => `${toCssName(key)}:${value}`)
    .join(";");
};

const themeRules = (theme: Theme) => {
  const selector = `:root[data-theme="${theme.id}"]`;
  const light = declarations(theme.light);
  const dark = `${declarations(theme.dark)};color-scheme:dark`;
  return [
    `${selector}{${light}}`,
    `@media (prefers-color-scheme:dark){${selector}:not(.light){${dark}}}`,
    `${selector}.dark{${dark}}`,
  ].join("");
};

const buildThemeCss = (themes: readonly Theme[]) => {
  return themes.map(themeRules).join("");
};

export default buildThemeCss;
