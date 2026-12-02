import { useState } from "react";

const storageKey = "lastExport.v1";

const readStored = () => {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
};

// The export last chosen, by option id, for the split button to repeat. A
// per-browser convenience: with storage blocked it lasts for this visit.
const useLastExport = () => {
  const [lastId, setLastId] = useState(readStored);
  const remember = (id: string) => {
    try {
      localStorage.setItem(storageKey, id);
    } catch {
      // Not saved: the choice still holds for this visit.
    }
    setLastId(id);
  };
  return { lastId, remember };
};

export default useLastExport;
