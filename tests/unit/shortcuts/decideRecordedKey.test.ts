import { describe, expect, it } from "vitest";

import decideRecordedKey from "@/lib/shortcuts/decideRecordedKey";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";

const keymap = resolveKeymap({}, "other");

const press = (key: string, code: string, shiftKey = false) => ({
  key,
  code,
  shiftKey,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
});

describe("decideRecordedKey", () => {
  it("cancels on Esc and clears on Backspace", () => {
    const escape = press("Escape", "Escape");
    expect(decideRecordedKey(escape, keymap, "zoomIn")).toEqual({
      type: "cancel",
    });
    const backspace = press("Backspace", "Backspace");
    expect(decideRecordedKey(backspace, keymap, "zoomIn")).toEqual({
      type: "save",
      combo: null,
    });
  });

  it("waits while only a modifier is held", () => {
    const shift = press("Shift", "ShiftLeft", true);
    expect(decideRecordedKey(shift, keymap, "zoomIn")).toBeNull();
  });

  it("saves a free combo and asks about a taken one", () => {
    const free = press("e", "KeyE");
    expect(decideRecordedKey(free, keymap, "splitAtPlayhead")).toEqual({
      type: "save",
      combo: "E",
    });
    const pressS = press("s", "KeyS");
    const taken = decideRecordedKey(pressS, keymap, "splitAtPlayhead");
    expect(taken).toEqual({
      type: "ask",
      combo: "S",
      check: { kind: "taken", holder: "toggleSkipPreview" },
    });
  });
});
