type ZoomChange = {
  scrollLeft: number;
  viewportWidth: number;
  fromZoom: number;
  toZoom: number;
  anchorX: number;
};

// The scroll position that keeps the point under anchorX (in pixels from
// the viewport's left edge) in place when the zoom changes.
const getZoomedScroll = (change: ZoomChange) => {
  const { scrollLeft, viewportWidth, fromZoom, toZoom, anchorX } = change;
  if (!(viewportWidth > 0) || !(fromZoom > 0)) return 0;
  const fraction = (scrollLeft + anchorX) / (viewportWidth * fromZoom);
  const next = fraction * viewportWidth * toZoom - anchorX;
  const maximum = viewportWidth * toZoom - viewportWidth;
  return Math.max(0, Math.min(next, maximum));
};

export default getZoomedScroll;
