import createStoredText from "@/components/storage/createStoredText";
import useStoredText from "@/components/storage/useStoredText";

const storedHeight = createStoredText("timelineShare.v1");

const parseShare = (text: string | null) => {
  const share = Number(text);
  if (!text || !Number.isFinite(share) || share <= 0 || share >= 1) return null;
  return share;
};

// The timeline's dragged height as a share of the workspace (0 to 1), so it
// carries between screens; null is the default layout (the timeline's own
// height, the viewer takes the rest).
const useTimelineHeight = () => {
  const share = parseShare(useStoredText(storedHeight));
  const saveShare = (next: number) => {
    storedHeight.write(next.toFixed(4));
  };
  const resetHeight = () => {
    storedHeight.write("");
  };
  return { share, saveShare, resetHeight };
};

export default useTimelineHeight;
