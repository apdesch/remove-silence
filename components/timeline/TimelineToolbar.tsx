import type { FC, ReactNode } from "react";

type TimelineToolbarProps = {
  trackLabel: ReactNode;
  selection: ReactNode;
  controls: ReactNode;
};

// The row above the track: its name, what's selected, then the controls on
// the right. The selection and controls keep the selection when pressed.
const TimelineToolbar: FC<TimelineToolbarProps> = ({
  trackLabel,
  selection,
  controls,
}) => (
  <div className="flex flex-wrap items-center gap-2">
    {trackLabel}
    <span data-keeps-selection className="contents">
      {selection}
    </span>
    <span className="flex-1" />
    <span data-keeps-selection className="flex items-center gap-1">
      {controls}
    </span>
  </div>
);

export default TimelineToolbar;
