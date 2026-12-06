import type { FC } from "react";

import rulerHeight from "./painting/rulerHeight";

type LaneLabelsProps = { laneCount: number };

const labelClassName = "pointer-events-none absolute left-1 mt-[3px] font-mono text-[11px] leading-none text-muted-foreground";
const stereoLabels = ["L", "R"];
const below = `(100% - ${rulerHeight}px)`;

const laneTop = (index: number) => {
  const share = `${index} / ${stereoLabels.length}`;
  return `calc(${rulerHeight}px + ${below} * ${share})`;
};

// Text, not canvas paint, so a resize never stretches it (RulerLabels).
// Each sits at the top of its lane: the lanes share the height below the
// ruler equally.
const LaneLabels: FC<LaneLabelsProps> = ({ laneCount }) => {
  if (laneCount !== stereoLabels.length) return null;
  return stereoLabels.map((label, index) => (
    <span
      key={label}
      aria-hidden
      className={labelClassName}
      style={{ top: laneTop(index) }}
    >
      {label}
    </span>
  ));
};

export default LaneLabels;
