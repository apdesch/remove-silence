import { useSyncExternalStore } from "react";

import type { StoredText } from "./createStoredText";

// The text is the snapshot (a stable string), so a component re-renders only
// when the saved value changes, here or in another tab.
const useStoredText = (stored: StoredText) => {
  return useSyncExternalStore(stored.subscribe, stored.read, () => null);
};

export default useStoredText;
