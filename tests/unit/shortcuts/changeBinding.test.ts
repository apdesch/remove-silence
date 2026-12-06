import { describe, expect, it } from "vitest";

import changeBinding from "@/lib/shortcuts/changeBinding";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";

const keymap = resolveKeymap({}, "other");

describe("changeBinding", () => {
  it("sets a free combo on one slot", () => {
    const overrides = changeBinding(keymap, {}, {
      action: "splitAtPlayhead",
      slot: 0,
      combo: "E",
    });
    expect(overrides).toEqual({ splitAtPlayhead: ["E"] });
    expect(resolveKeymap(overrides, "other").splitAtPlayhead).toEqual(["E"]);
  });

  it("adds a second binding and clears one", () => {
    const added = changeBinding(keymap, {}, {
      action: "zoomToFit",
      slot: 1,
      combo: "F",
    });
    expect(added.zoomToFit).toEqual(["Shift+Z", "F"]);
    const redo = changeBinding(keymap, {}, {
      action: "redo",
      slot: 1,
      combo: null,
    });
    expect(redo.redo).toEqual(["Ctrl+Shift+Z"]);
  });

  it("takes a combo from the action that held it", () => {
    const overrides = changeBinding(keymap, {}, {
      action: "splitAtPlayhead",
      slot: 0,
      combo: "S",
    });
    expect(overrides.splitAtPlayhead).toEqual(["S"]);
    expect(overrides.toggleSkipPreview).toEqual([]);
    const resolved = resolveKeymap(overrides, "other");
    expect(resolved.toggleSkipPreview).toEqual([]);
  });
});
