import { describe, expect, it } from "vitest";

import type { Platform } from "@/lib/shortcuts/getComboLabelParts";

import isReservedCombo from "@/lib/shortcuts/isReservedCombo";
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
  it("applies valid overrides in normalized form", () => {
    const keymap = resolveKeymap({ splitAtPlayhead: ["e"] }, "other");
    expect(keymap.splitAtPlayhead).toEqual(["E"]);
  });

  it("allows clearing an action", () => {
    expect(resolveKeymap({ zoomToFit: [] }, "other").zoomToFit).toEqual([]);
  });

  it("ignores invalid overrides and keeps the default", () => {
    const overrides = {
      splitAtPlayhead: "E",
      undo: ["A", "B", "C"],
      redo: ["Ctrl+W"],
      zoomIn: ["Ctrl+"],
      notAnAction: ["Q"],
    };
    const keymap = resolveKeymap(overrides, "other");
    expect(keymap.splitAtPlayhead).toEqual(["B"]);
    expect(keymap.undo).toEqual(["Ctrl+Z"]);
    expect(keymap.redo).toEqual(["Ctrl+Shift+Z", "Ctrl+Y"]);
    expect(keymap.zoomIn).toEqual(["Equal"]);
    expect(keymap).not.toHaveProperty("notAnAction");
  });

  it("ignores a saved binding for an action that no longer exists", () => {
    const keymap = resolveKeymap({ toggleKeep: ["E"] }, "other");
    expect(keymap).toEqual(defaults);
    expect(Object.values(keymap).flat()).not.toContain("E");
  });

  it("ignores storage that is not an object", () => {
    expect(resolveKeymap(null, "other")).toEqual(defaults);
    expect(resolveKeymap("broken", "other")).toEqual(defaults);
  });

  it("unbinds a default that an override takes over", () => {
    const keymap = resolveKeymap({ playPause: ["B"] }, "other");
    expect(keymap.playPause).toEqual(["B"]);
    expect(keymap.splitAtPlayhead).toEqual([]);
  });

  it("drops a later override that conflicts with an earlier one", () => {
    const overrides = { playPause: ["Q"], splitAtPlayhead: ["Q"] };
    const keymap = resolveKeymap(overrides, "other");
    expect(keymap.playPause).toEqual(["Q"]);
    expect(keymap.splitAtPlayhead).toEqual(["B"]);
  });
});
