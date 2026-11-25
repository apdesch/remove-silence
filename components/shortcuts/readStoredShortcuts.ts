import shortcutsStorageKey from "./shortcutsStorageKey";

// The saved shortcut changes as stored text; null when there are none or
// storage is blocked.
const readStoredShortcuts = () => {
  try {
    return localStorage.getItem(shortcutsStorageKey);
  } catch {
    return null;
  }
};

export default readStoredShortcuts;
