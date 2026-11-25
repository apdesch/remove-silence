import type { Keymap } from "./resolveKeymap";
import type { ShortcutSection } from "./shortcutCatalog";

// The editor's search: an action shows when its name or one of its keys
// contains the query, ignoring case; sections left empty are dropped.
const filterShortcuts = (
  sections: readonly ShortcutSection[],
  keymap: Keymap,
  query: string,
) => {
  const wanted = query.trim().toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(wanted);
  return sections
    .map((section) => ({
      ...section,
      shortcuts: section.shortcuts.filter((shortcut) => {
        return matches(shortcut.name) || keymap[shortcut.action].some(matches);
      }),
    }))
    .filter((section) => section.shortcuts.length > 0);
};

export default filterShortcuts;
