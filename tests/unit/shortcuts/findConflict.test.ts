import { describe, expect, it } from "vitest";

import findConflict from "@/lib/shortcuts/findConflict";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";

const defaults = resolveKeymap({}, "other");

describe("findConflict", () => {
  it("names the action already using a combo", () => {
    expect(findConflict(defaults, "S", "zoomToFit")).toBe(
      "toggleSkipPreview",
    );
    expect(findConflict(defaults, "shift+ctrl+z", "undo")).toBe("redo");
  });

  it("ignores the action being edited and unused combos", () => {
    expect(findConflict(defaults, "B", "splitAtPlayhead")).toBeNull();
    expect(findConflict(defaults, "Q", "splitAtPlayhead")).toBeNull();
  });
});
