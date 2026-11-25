import { createContext } from "react";

// Opens the shortcut editor from anywhere (the Settings menu); the app
// shell owns the dialog.
const OpenShortcutsContext = createContext<() => void>(() => undefined);

export default OpenShortcutsContext;
