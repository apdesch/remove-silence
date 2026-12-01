import useScrubDrag from "@/components/player/tape/useScrubDrag";
import getPointerFraction from "@/components/ui/getPointerFraction";
import toSeekSeconds, { type TimelineSeek } from "./toSeekSeconds";

// Dragging the ruler moves the playhead, and with Scrub audio on plays
// the audio under it at the drag's speed.
const useRulerScrub = (ruler: TimelineSeek) => {
  return useScrubDrag((event) => {
    const fraction = getPointerFraction(event);
    const seconds = toSeekSeconds(ruler, fraction, event.shiftKey);
    ruler.onSeek(seconds);
    return seconds;
  });
};

export default useRulerScrub;
