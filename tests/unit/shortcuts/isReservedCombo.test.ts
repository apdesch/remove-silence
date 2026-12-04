import { describe, expect, it } from "vitest";

import isReservedCombo from "@/lib/shortcuts/isReservedCombo";

describe("isReservedCombo", () => {
  it("reserves escape and browser tab combos", () => {
    const reserved = ["Escape", "Ctrl+Tab", "Ctrl+W", "ctrl+shift+t", "Meta+Q"];
    reserved.forEach((combo) => expect(isReservedCombo(combo)).toBe(true));
    expect(isReservedCombo("Ctrl+Z")).toBe(false);
  });

  it("lets Tab and Shift+Tab be assigned", () => {
    expect(isReservedCombo("Tab")).toBe(false);
    expect(isReservedCombo("Shift+Tab")).toBe(false);
  });
});
