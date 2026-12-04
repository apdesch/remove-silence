import { describe, expect, it } from "vitest";

import toCanvasFont from "@/components/timeline/painting/toCanvasFont";

describe("toCanvasFont", () => {
  it("sizes the font in device pixels with the theme's family", () => {
    const family = "'JetBrains Mono', 'JetBrains Mono Fallback'";
    expect(toCanvasFont(20, family)).toBe(
      "20px 'JetBrains Mono', 'JetBrains Mono Fallback', monospace",
    );
  });

  it("never passes var() to the canvas, which would shrink the text", () => {
    const fallback = "20px monospace, monospace";
    expect(toCanvasFont(20, "var(--font-mono)")).toBe(fallback);
    expect(toCanvasFont(20, "")).toBe(fallback);
  });
});
