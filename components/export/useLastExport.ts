import createStoredText from "@/components/storage/createStoredText";
import useStoredText from "@/components/storage/useStoredText";

const storedLastExport = createStoredText("lastExport.v1");

// The export last chosen, by option id, for the split button to repeat.
const useLastExport = () => {
  const lastId = useStoredText(storedLastExport);
  return { lastId, remember: storedLastExport.write };
};

export default useLastExport;
