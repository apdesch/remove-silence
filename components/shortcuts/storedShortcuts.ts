import createStoredText from "@/components/storage/createStoredText";

// The saved shortcut changes, read by the shortcut editor and, on each key
// press, by the key handler.
const storedShortcuts = createStoredText("keyboardShortcuts.v1");

export default storedShortcuts;
