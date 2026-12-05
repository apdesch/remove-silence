// The viewer keeps this much room however tall the timeline is dragged.
const viewerMinHeight = 120;

// The grid does the limits: the timeline's row grows toward the chosen size
// (a share of the workspace, so it fits any screen, or px while dragging)
// only as far as the free space allows, and never below its own minimum
// (the lanes' 64 px), so nothing has to be measured.
const toTimelineRows = (size: string) => {
  return `minmax(${viewerMinHeight}px,1fr) minmax(min-content,${size})`;
};

export default toTimelineRows;
