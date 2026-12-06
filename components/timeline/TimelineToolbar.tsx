import type { FC, ReactNode } from "react";

type TimelineToolbarProps = {
  heading: ReactNode;
  selection: ReactNode;
  tools: ReactNode;
};

const toolsClassName = "ml-auto flex shrink-0 items-center gap-2";

// One row at every width, so selecting, clearing or resizing the window
// never moves the track below: the heading and what's selected on the
// left, the tools on the right.
const TimelineToolbar: FC<TimelineToolbarProps> = ({
  heading,
  selection,
  tools,
}) => (
  <div className="flex min-h-8 items-center gap-2 pointer-coarse:min-h-11">
    {heading}
    {selection}
    <span data-keeps-selection className={toolsClassName}>
      {tools}
    </span>
  </div>
);

export default TimelineToolbar;
