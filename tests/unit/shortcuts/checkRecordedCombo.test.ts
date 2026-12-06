import { describe, expect, it } from "vitest";

import checkRecordedCombo from "@/lib/shortcuts/checkRecordedCombo";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";

const keymap = resolveKeymap({}, "other");

describe("checkRecordedCombo", () => {
  it("lets a free combo through", () => {
    expect(checkRecordedCombo(keymap, "splitAtPlayhead", "E")).toEqual({
      kind: "free",
    });
  });

  it("names the action already holding a combo", () => {
    expect(checkRecordedCombo(keymap, "splitAtPlayhead", "S")).toEqual({
      kind: "taken",
      holder: "toggleSkipPreview",
    });
  });

  it("rejects built-in and browser combos, and warns on risky ones", () => {
    expect(checkRecordedCombo(keymap, "zoomIn", "Escape")).toEqual({
      kind: "reserved",
      isBuiltIn: true,
    });
    expect(checkRecordedCombo(keymap, "zoomIn", "Ctrl+W")).toEqual({
      kind: "reserved",
      isBuiltIn: false,
    });
    expect(checkRecordedCombo(keymap, "zoomIn", "Ctrl+R")).toEqual({
      kind: "warn",
    });
  });

  it("warns before taking over reload, address bar and print", () => {
    ["F5", "Ctrl+L", "Meta+P"].forEach((combo) => {
      expect(checkRecordedCombo(keymap, "zoomIn", combo)).toEqual({
        kind: "warn",
      });
    });
  });
});
