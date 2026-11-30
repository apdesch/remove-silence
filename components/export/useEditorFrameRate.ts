import { useState } from "react";
import editorFrameRates, {
  type EditorFrameRate,
} from "@/lib/export/nle/editorFrameRates";

const storageKey = "editorFrameRate.v1";

// A per-browser convenience: storage can be missing or blocked, and then
// the default (29.97 DF) applies.
const findRate = (id: string | null) => {
  return editorFrameRates.options.find((option) => option.id === id);
};

const readStored = (): EditorFrameRate => {
  const { fallback } = editorFrameRates;
  try {
    return findRate(localStorage.getItem(storageKey)) ?? fallback;
  } catch {
    return fallback;
  }
};

const store = (id: string) => {
  try {
    localStorage.setItem(storageKey, id);
  } catch {
    // Not saved: the choice still holds for this visit.
  }
};

// The timeline rate an audio file goes to editors at, remembered.
const useEditorFrameRate = () => {
  const [editorRate, setEditorRate] = useState(readStored);
  const chooseRate = (id: string) => {
    const found = findRate(id);
    if (!found) return;
    store(id);
    setEditorRate(found);
  };
  return { editorRate, chooseRate };
};

export default useEditorFrameRate;
