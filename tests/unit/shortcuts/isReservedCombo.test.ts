import { describe, expect, it } from "vitest";
import isReservedCombo from "@/lib/shortcuts/isReservedCombo";
import needsWarning from "@/lib/shortcuts/needsWarning";

describe("reserved and warning combos", () => {
  it("reserves focus, escape and browser tab combos", () => {
    ["Tab", "Escape", "Ctrl+W", "ctrl+shift+t", "Meta+Q"].forEach((combo) => {
      expect(isReservedCombo(combo)).toBe(true);
    });
    expect(isReservedCombo("Ctrl+Z")).toBe(false);
  });

  it("warns before taking over reload, address bar and print", () => {
    expect(needsWarning("Ctrl+R")).toBe(true);
    expect(needsWarning("F5")).toBe(true);
    expect(needsWarning("R")).toBe(false);
  });
});
