import type { FC } from "react";

const markerClassName = "absolute -top-0.5 left-1/2 size-0 -translate-x-1/2 border-x-[6px] border-t-[8px] border-x-transparent border-t-playhead";

// The playhead's downward triangle, the same on the stage and the timeline.
const PlayheadMarker: FC = () => <span className={markerClassName} />;

export default PlayheadMarker;
