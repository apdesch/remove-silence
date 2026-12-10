import type { FC } from "react";

type SelectionLabelProps = { name: string; range: string };

const rangeClassName = "shrink-999 truncate font-mono text-xs text-muted-foreground tabular-nums pointer-coarse:hidden";

// What's selected, after the heading so its changing length never moves
// anything before it. Phones have no room for it; the selection itself
// shows on the track.
const SelectionLabel: FC<SelectionLabelProps> = ({ name, range }) => (
  <span
    data-keeps-selection
    className="flex min-w-0 items-center gap-2 max-sm:hidden"
  >
    <span aria-hidden className="h-5 w-px shrink-0 bg-border" />
    <span className="truncate text-sm text-foreground">{name}</span>
    <span className={rangeClassName}>{range}</span>
  </span>
);

export default SelectionLabel;
