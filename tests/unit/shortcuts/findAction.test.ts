import { describe, expect, it } from "vitest";

import findAction from "@/lib/shortcuts/findAction";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";

const keymap = resolveKeymap(null, "other");

describe("findAction", () => {
  it("finds the action bound to a combo", () => {
    expect(findAction(keymap, "Space")).toEqual({
      action: "playPause",
      isLarge: false,
    });
    expect(findAction(keymap, "Ctrl+Z")?.action).toBe("undo");
  });

  it("treats Alt with a binding as the same action, larger", () => {
    expect(findAction(keymap, "Alt+BracketLeft")).toEqual({
      action: "nudgeStartBack",
      isLarge: true,
    });
  });

  it("returns null for unbound combos", () => {
    expect(findAction(keymap, "Ctrl+Q")).toBeNull();
    expect(findAction(keymap, "Alt+Q")).toBeNull();
  });
});
