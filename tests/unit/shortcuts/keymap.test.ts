import { describe, expect, it } from "vitest";
import type { Platform } from "@/lib/shortcuts/getComboLabelParts";
import findConflict from "@/lib/shortcuts/findConflict";
import isReservedCombo from "@/lib/shortcuts/isReservedCombo";
import needsWarning from "@/lib/shortcuts/needsWarning";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";

const defaults = resolveKeymap({}, "other");

describe("resolveKeymap defaults", () => {
  it("uses Ctrl on Linux and Windows, Meta on macOS", () => {
    expect(defaults.undo).toEqual(["Ctrl+Z"]);
    expect(defaults.redo).toEqual(["Ctrl+Shift+Z", "Ctrl+Y"]);
    const mac = resolveKeymap({}, "mac");
    expect(mac.undo).toEqual(["Meta+Z"]);
    expect(mac.redo).toEqual(["Shift+Meta+Z", "Meta+Y"]);
  });

  it("never binds one combo to two actions", () => {
    const platforms: readonly Platform[] = ["other", "mac"];
    platforms.forEach((platform) => {
      const keymap = resolveKeymap({}, platform);
      const combos = Object.values(keymap).flat();
      expect(new Set(combos).size).toBe(combos.length);
    });
  });

  it("does not bind reserved combos", () => {
    const combos = Object.values(defaults).flat();
    expect(combos.filter(isReservedCombo)).toEqual([]);
  });
});

describe("resolveKeymap overrides", () => {
  it("applies valid overrides in normalised form", () => {
    const keymap = resolveKeymap({ toggleKeep: ["e"] }, "other");
    expect(keymap.toggleKeep).toEqual(["E"]);
  });

  it("allows clearing an action", () => {
    expect(resolveKeymap({ zoomToFit: [] }, "other").zoomToFit).toEqual([]);
  });

  it("ignores invalid overrides and keeps the default", () => {
    const overrides = {
      toggleKeep: "E",
      undo: ["A", "B", "C"],
      redo: ["Ctrl+W"],
      zoomIn: ["Ctrl+"],
      notAnAction: ["Q"],
    };
    const keymap = resolveKeymap(overrides, "other");
    expect(keymap.toggleKeep).toEqual(["T"]);
    expect(keymap.undo).toEqual(["Ctrl+Z"]);
    expect(keymap.redo).toEqual(["Ctrl+Shift+Z", "Ctrl+Y"]);
    expect(keymap.zoomIn).toEqual(["Equal"]);
    expect(keymap).not.toHaveProperty("notAnAction");
  });

  it("ignores storage that is not an object", () => {
    expect(resolveKeymap(null, "other")).toEqual(defaults);
    expect(resolveKeymap("broken", "other")).toEqual(defaults);
  });

  it("unbinds a default that an override takes over", () => {
    const keymap = resolveKeymap({ playPause: ["T"] }, "other");
    expect(keymap.playPause).toEqual(["T"]);
    expect(keymap.toggleKeep).toEqual([]);
  });

  it("drops a later override that conflicts with an earlier one", () => {
    const overrides = { playPause: ["Q"], toggleKeep: ["Q"] };
    const keymap = resolveKeymap(overrides, "other");
    expect(keymap.playPause).toEqual(["Q"]);
    expect(keymap.toggleKeep).toEqual(["T"]);
  });
});

describe("findConflict", () => {
  it("names the action already using a combo", () => {
    expect(findConflict(defaults, "S", "zoomToFit")).toBe(
      "toggleSkipPreview",
    );
    expect(findConflict(defaults, "shift+ctrl+z", "undo")).toBe("redo");
  });

  it("ignores the action being edited and unused combos", () => {
    expect(findConflict(defaults, "T", "toggleKeep")).toBeNull();
    expect(findConflict(defaults, "Q", "toggleKeep")).toBeNull();
  });
});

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
