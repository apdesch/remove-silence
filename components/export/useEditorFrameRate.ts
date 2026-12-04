import editorFrameRates from "@/lib/export/nle/editorFrameRates";

import createStoredText from "@/components/storage/createStoredText";
import useStoredText from "@/components/storage/useStoredText";

const storedRate = createStoredText("editorFrameRate.v1");

const findRate = (id: string | null) => {
  return editorFrameRates.options.find((option) => option.id === id);
};

// The timeline rate an audio file goes to editors at, remembered; an
// unknown or missing id falls back to the default (29.97).
const useEditorFrameRate = () => {
  const editorRate = findRate(useStoredText(storedRate));
  const chooseRate = (id: string) => {
    if (findRate(id)) storedRate.write(id);
  };
  return { editorRate: editorRate ?? editorFrameRates.fallback, chooseRate };
};

export default useEditorFrameRate;
