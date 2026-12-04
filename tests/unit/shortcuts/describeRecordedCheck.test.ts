import { describe, expect, it } from "vitest";

import type { RecordedCheck } from "@/lib/shortcuts/checkRecordedCombo";

import describeRecordedCheck from "@/lib/shortcuts/describeRecordedCheck";

describe("describeRecordedCheck", () => {
  it("offers Replace for a key another action holds", () => {
    const taken: RecordedCheck = { kind: "taken", holder: "toggleSkipPreview" };
    expect(describeRecordedCheck(taken, "S", "Skip silences")).toEqual({
      message: "S is already used by “Skip silences”.",
      confirmLabel: "Replace",
    });
  });

  it("only cancels for reserved keys, with the reason", () => {
    const builtIn = describeRecordedCheck(
      { kind: "reserved", isBuiltIn: true },
      "Esc",
      "",
    );
    expect(builtIn).toEqual({
      message: "Esc is built in.",
      confirmLabel: null,
    });
    const browser = describeRecordedCheck(
      { kind: "reserved", isBuiltIn: false },
      "Ctrl+W",
      "",
    );
    expect(browser.message).toBe("The browser keeps Ctrl+W for itself.");
  });

  it("asks before taking a browser shortcut", () => {
    const warn = describeRecordedCheck({ kind: "warn" }, "Ctrl+R", "");
    expect(warn.confirmLabel).toBe("Use anyway");
  });
});
