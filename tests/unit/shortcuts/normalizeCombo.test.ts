import { describe, expect, it } from "vitest";

import normalizeCombo from "@/lib/shortcuts/normalizeCombo";

describe("normalizeCombo", () => {
  it("reorders modifiers into the fixed order", () => {
    expect(normalizeCombo("Shift+Ctrl+Z")).toBe("Ctrl+Shift+Z");
    expect(normalizeCombo(" Alt + BracketLeft ")).toBe("Alt+BracketLeft");
  });

  it("accepts any letter case", () => {
    expect(normalizeCombo("shift+e")).toBe("Shift+E");
    expect(normalizeCombo("CTRL+meta+k")).toBe("Ctrl+Meta+K");
  });

  it("rejects malformed combos", () => {
    expect(normalizeCombo("")).toBeNull();
    expect(normalizeCombo("Ctrl+")).toBeNull();
    expect(normalizeCombo("Shift")).toBeNull();
    expect(normalizeCombo("Ctrl+Ctrl+Z")).toBeNull();
    expect(normalizeCombo("Hyper+Z")).toBeNull();
  });
});
