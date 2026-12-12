import type { RefObject } from "react";
import type { ZoomBy } from "./useZoomLevel";

type PlayheadZoom = Readonly<{
  scrollRef: RefObject<HTMLDivElement | null>;
  zoom: number;
  zoomBy: ZoomBy;
  readPlayheadFraction: () => number | null;
}>;

// Where the playhead sits on screen, or the middle when it's out of view:
// someone who scrolled away is looking at another part of the file, and
// pulling the view back to the playhead would lose their place.
// A trim handle can bleed past the content, so its width comes from the
// zoom, not the scroll width.
const findAnchor = (
  element: HTMLDivElement,
  fraction: number | null,
  zoom: number,
) => {
  const width = element.clientWidth;
  if (fraction === null) return width / 2;
  const onScreenX = fraction * width * zoom - element.scrollLeft;
  const isOnScreen = onScreenX >= 0 && onScreenX <= width;
  return isOnScreen ? onScreenX : width / 2;
};

// The keys' and buttons' zoom: the playhead keeps its place on screen.
const usePlayheadZoom = (options: PlayheadZoom) => {
  const { scrollRef, zoom, zoomBy, readPlayheadFraction } = options;
  return (factor: number) => {
    const element = scrollRef.current;
    if (!element) return;
    zoomBy(factor, findAnchor(element, readPlayheadFraction(), zoom));
  };
};

export default usePlayheadZoom;
