import { describe, expect, it } from "vitest";

import isReservedCombo from "@/lib/shortcuts/isReservedCombo";
import needsWarning from "@/lib/shortcuts/needsWarning";

describe("reserved and warning combos", () => {
  it("reserves escape and browser tab combos", () => {
    const reserved = ["Escape", "Ctrl+Tab", "Ctrl+W", "ctrl+shift+t", "Meta+Q"];
    reserved.forEach((combo) => expect(isReservedCombo(combo)).toBe(true));
    expect(isReservedCombo("Ctrl+Z")).toBe(false);
  });

  it("lets Tab and Shift+Tab be assigned", () => {
    expect(isReservedCombo("Tab")).toBe(false);
    expect(isReservedCombo("Shift+Tab")).toBe(false);
  });

  it("warns before taking over reload, address bar and print", () => {
    expect(needsWarning("Ctrl+R")).toBe(true);
    expect(needsWarning("F5")).toBe(true);
    expect(needsWarning("R")).toBe(false);
  });
});
