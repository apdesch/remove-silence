type StoredText = Readonly<{
  read: () => string | null;
  write: (text: string) => void;
  subscribe: (onChange: () => void) => () => void;
}>;

const toChangeEvent = (key: string) => `storedtextchange:${key}`;

const readSaved = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// Returns what couldn't be saved (storage blocked or full), for the caller
// to keep in memory so the choice still holds for this visit.
const save = (key: string, text: string) => {
  try {
    localStorage.setItem(key, text);
    return null;
  } catch {
    return text;
  }
};

// Writes here and in other tabs (the "storage" event) both notify.
const listen = (key: string, onChange: () => void) => {
  const changeEvent = toChangeEvent(key);
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
};

// One saved value in localStorage, shared by every component that reads it.
const createStoredText = (key: string): StoredText => {
  let unsaved: string | null = null;
  const write = (text: string) => {
    unsaved = save(key, text);
    window.dispatchEvent(new Event(toChangeEvent(key)));
  };
  return {
    read: () => unsaved ?? readSaved(key),
    write,
    subscribe: (onChange) => listen(key, onChange),
  };
};

export type { StoredText };
export default createStoredText;
