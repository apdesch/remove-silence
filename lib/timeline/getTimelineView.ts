type TimelineScroll = { scrollLeft: number; viewportWidth: number };
type TimelineView = { firstFrame: number; lastFrame: number };

// The frames in view, given how far the zoomed timeline is scrolled.
const getTimelineView = (
  scroll: TimelineScroll,
  zoom: number,
  totalFrames: number,
): TimelineView => {
  const contentWidth = scroll.viewportWidth * zoom;
  if (!(contentWidth > 0)) return { firstFrame: 0, lastFrame: totalFrames };
  const toFrame = (pixels: number) => (pixels / contentWidth) * totalFrames;
  const firstFrame = toFrame(scroll.scrollLeft);
  const lastFrame = toFrame(scroll.scrollLeft + scroll.viewportWidth);
  return { firstFrame, lastFrame: Math.max(lastFrame, firstFrame + 1) };
};

export type { TimelineScroll, TimelineView };
export default getTimelineView;
