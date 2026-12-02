import type { FC, ReactNode } from "react";

type TimelineToolbarProps = {
  trackLabel: ReactNode;
  selection: ReactNode;
  hasSelection: boolean;
  controls: ReactNode;
};

// Below lg the first row holds the track label, or the selection in its
// place, at one fixed height, and the controls sit on the row below, so
// selecting never pushes the track down. From lg everything fits on one row,
// except with touch-sized controls, which keep the two rows.
const slotClassName = "flex min-h-8 basis-full items-center gap-2 pointer-coarse:min-h-11 lg:pointer-fine:basis-auto";
const hiddenLabelClassName = "max-lg:hidden pointer-coarse:hidden";

const TimelineToolbar: FC<TimelineToolbarProps> = ({
  trackLabel,
  selection,
  hasSelection,
  controls,
}) => {
  const labelClassName = hasSelection ? hiddenLabelClassName : "";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`${slotClassName} ${labelClassName}`}>
        {trackLabel}
      </span>
      {hasSelection && (
        <span data-keeps-selection className={slotClassName}>
          {selection}
        </span>
      )}
      <span className="flex-1" />
      <span data-keeps-selection className="flex flex-wrap items-center justify-end gap-2">
        {controls}
      </span>
    </div>
  );
};

export default TimelineToolbar;
