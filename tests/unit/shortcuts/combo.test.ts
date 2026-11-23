import { describe, expect, it } from "vitest";
import comboFromPress from "@/lib/shortcuts/comboFromPress";
import getComboLabelParts from "@/lib/shortcuts/getComboLabelParts";
import normalizeCombo from "@/lib/shortcuts/normalizeCombo";
import type { KeyPress } from "@/lib/shortcuts/comboFromPress";

const press = (key: string, code: string, held: Partial<KeyPress> = {}) => {
  return {
    key,
    code,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    ...held,
  };
};

describe("comboFromPress", () => {
  it("uses the typed letter so other layouts work", () => {
    expect(comboFromPress(press("t", "KeyT"))).toBe("T");
    expect(comboFromPress(press("z", "KeyY"))).toBe("Z");
  });

  it("orders modifiers as Ctrl, Alt, Shift, Meta", () => {
    const held = { metaKey: true, shiftKey: true, ctrlKey: true };
    expect(comboFromPress(press("Z", "KeyZ", held))).toBe("Ctrl+Shift+Meta+Z");
  });

  it("uses the physical key for digits and punctuation", () => {
    const shift = { shiftKey: true };
    expect(comboFromPress(press("!", "Digit1", shift))).toBe("Shift+1");
    expect(comboFromPress(press("{", "BracketLeft", shift))).toBe(
      "Shift+BracketLeft",
    );
    expect(comboFromPress(press("?", "Slash", shift))).toBe("Shift+Slash");
  });

  it("names special keys by their code", () => {
    expect(comboFromPress(press(" ", "Space"))).toBe("Space");
    expect(comboFromPress(press("ArrowLeft", "ArrowLeft"))).toBe("ArrowLeft");
    expect(comboFromPress(press("F5", "F5"))).toBe("F5");
  });

  it("ignores a modifier pressed on its own", () => {
    const shift = { shiftKey: true };
    expect(comboFromPress(press("Shift", "ShiftLeft", shift))).toBeNull();
    expect(comboFromPress(press("Control", "ControlLeft"))).toBeNull();
  });

  it("ignores presses with no usable key", () => {
    expect(comboFromPress(press("Unidentified", ""))).toBeNull();
  });
});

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

describe("getComboLabelParts", () => {
  it("labels modifiers for each platform", () => {
    expect(getComboLabelParts("Ctrl+Shift+Z", "other")).toEqual([
      "Ctrl",
      "Shift",
      "Z",
    ]);
    expect(getComboLabelParts("Meta+Shift+Z", "mac")).toEqual(["⇧", "⌘", "Z"]);
  });

  it("shows symbols and arrows instead of key codes", () => {
    expect(getComboLabelParts("Shift+BracketLeft", "other")).toEqual([
      "Shift",
      "[",
    ]);
    expect(getComboLabelParts("ArrowUp", "mac")).toEqual(["↑"]);
  });

  it("returns no parts for an invalid combo", () => {
    expect(getComboLabelParts("Ctrl+", "other")).toEqual([]);
  });
});
