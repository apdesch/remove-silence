import type { TimelineView } from "./getTimelineView";

// The waveform is painted an eighth of a screen past each edge of the view
// and scrolls with the track, so while the browser scrolls ahead of the next
// paint there's already waveform under the silences it brings into view. A
// half screen doubled the paint and dropped frames while scrolling.
const widenView = (view: TimelineView, totalFrames: number): TimelineView => {
  const margin = (view.lastFrame - view.firstFrame) / 8;
  const firstFrame = Math.max(view.firstFrame - margin, 0);
  const lastFrame = Math.min(view.lastFrame + margin, totalFrames);
  return { firstFrame, lastFrame: Math.max(lastFrame, firstFrame + 1) };
};

export default widenView;
