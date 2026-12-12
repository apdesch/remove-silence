import createStoredText from "@/components/storage/createStoredText";
import useStoredText from "@/components/storage/useStoredText";

const storedLastExport = createStoredText("lastExport.v1");

// Resolve and Avid had their own entries; both now open Other editors.
const retiredIds = new Map([["resolve", "otio"], ["avid", "otio"]]);

// The export last chosen, by option id, for the split button to repeat.
const useLastExport = () => {
  const storedId = useStoredText(storedLastExport);
  const lastId = retiredIds.get(storedId ?? "") ?? storedId;
  return { lastId, remember: storedLastExport.write };
};

export default useLastExport;
