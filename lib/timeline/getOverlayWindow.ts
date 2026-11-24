import type { TimelineView } from "./getTimelineView";

// The frames whose buttons are drawn: the view plus one view's width on
// each side, so scrolling a little never shows a gap. Everything further
// away isn't in the page, which keeps long files light.
const getOverlayWindow = (view: TimelineView) => {
  const span = view.lastFrame - view.firstFrame;
  return { start: view.firstFrame - span, end: view.lastFrame + span };
};

export default getOverlayWindow;
