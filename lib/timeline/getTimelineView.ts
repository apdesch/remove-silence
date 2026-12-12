type TimelineScroll = { scrollLeft: number; viewportWidth: number };
type TimelineView = { firstFrame: number; lastFrame: number };

const getTimelineView = (
  scroll: TimelineScroll,
  zoom: number,
  totalFrames: number,
): TimelineView => {
  const contentWidth = scroll.viewportWidth * zoom;
  if (!(contentWidth > 0)) return { firstFrame: 0, lastFrame: totalFrames };
  const toFrame = (pixels: number) => (pixels / contentWidth) * totalFrames;
  // The browser clamps the scroll when the content shrinks (Zoom to fit)
  // without always sending a scroll event, so the last one can be past the
  // end: clamp it the same way.
  const maxScroll = Math.max(contentWidth - scroll.viewportWidth, 0);
  const scrollLeft = Math.min(Math.max(scroll.scrollLeft, 0), maxScroll);
  const firstFrame = toFrame(scrollLeft);
  const lastFrame = toFrame(scrollLeft + scroll.viewportWidth);
  return { firstFrame, lastFrame: Math.max(lastFrame, firstFrame + 1) };
};

export type { TimelineScroll, TimelineView };
export default getTimelineView;
