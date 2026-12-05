// The viewer keeps this much room however tall the timeline is dragged; where
// Detection sits beside it, useStageLimit raises it to keep the Threshold
// field in view.
const viewerMinHeight = "var(--stage-min-height,120px)";

// The grid does the limits: the timeline's row grows toward the chosen size
// (a share of the workspace, so it fits any screen, or px while dragging)
// only as far as the free space allows, and never below its own minimum
// (the lanes' 64 px).
const toTimelineRows = (size: string) => {
  return `minmax(${viewerMinHeight},1fr) minmax(min-content,${size})`;
};

export default toTimelineRows;
