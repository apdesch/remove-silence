import { describe, expect, it } from "vitest";

import buildThemeCss from "@/lib/theme/buildThemeCss";
import themes from "@/lib/theme/themes";

const css = buildThemeCss(themes);

describe("buildThemeCss", () => {
  it("writes light variables for every theme", () => {
    themes.forEach((theme) => {
      expect(css).toContain(`:root[data-theme="${theme.id}"]{`);
    });
    expect(css).toContain("--muted-foreground:#475569");
  });

  it("follows the system dark mode unless light is forced", () => {
    const selector = ':root[data-theme="default"]:not(.light)';
    expect(css).toContain(`@media (prefers-color-scheme:dark){${selector}{`);
  });

  it("applies dark variables when dark is forced", () => {
    expect(css).toContain(':root[data-theme="nord"].dark{--background:#2e3440');
    expect(css).toContain("color-scheme:dark");
  });
});
