import { describe, expect, it } from "vitest";

import actionIds from "@/lib/shortcuts/actionIds";
import shortcutCatalog from "@/lib/shortcuts/shortcutCatalog";

describe("shortcutCatalog", () => {
  it("lists every action exactly once", () => {
    const listed = shortcutCatalog.flatMap((section) => {
      return section.shortcuts.map((shortcut) => shortcut.action);
    });
    expect(listed.toSorted()).toEqual([...actionIds].toSorted());
  });
});
