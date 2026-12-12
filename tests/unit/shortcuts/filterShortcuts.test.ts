import { describe, expect, it } from "vitest";

import filterShortcuts from "@/lib/shortcuts/filterShortcuts";
import resolveKeymap from "@/lib/shortcuts/resolveKeymap";
import shortcutCatalog from "@/lib/shortcuts/shortcutCatalog";

const keymap = resolveKeymap({}, "other");

const actions = (query: string) => {
  return filterShortcuts(shortcutCatalog, keymap, query).flatMap((section) => {
    return section.shortcuts.map((shortcut) => shortcut.action);
  });
};

describe("filterShortcuts", () => {
  it("keeps everything for an empty query", () => {
    const all = shortcutCatalog.flatMap((section) => section.shortcuts);
    expect(actions("  ").length).toBe(all.length);
  });

  it("matches names and keys, ignoring case", () => {
    expect(actions("zoom")).toEqual(["zoomIn", "zoomOut", "zoomToFit"]);
    expect(actions("shift+z")).toEqual(["redo", "zoomToFit"]);
  });

  it("drops sections with nothing left", () => {
    const sections = filterShortcuts(shortcutCatalog, keymap, "silent region");
    expect(sections.map((section) => section.group)).toEqual(["Edit"]);
  });
});
