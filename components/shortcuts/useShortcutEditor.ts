import { useState } from "react";

import useShortcuts from "./useShortcuts";

// Whether the shortcut editor is open; ? (showShortcuts) opens it from
// anywhere, with or without a file open.
const useShortcutEditor = () => {
  const [isOpen, setIsOpen] = useState(false);
  useShortcuts(({ action }) => {
    if (action !== "showShortcuts") return false;
    setIsOpen(true);
    return true;
  });
  return { isOpen, setIsOpen, open: () => setIsOpen(true) };
};

export default useShortcutEditor;
