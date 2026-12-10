import type { FC } from "react";

import ProgressBar from "./ProgressBar";

type LoadStep = Readonly<{ number: number; total: number }>;

// step: null for a step the count didn't expect, which gets its own bar.
type ProgressNoticeProps = {
  title: string;
  step: LoadStep | null;
  label: string;
  fraction: number;
  note: string | null;
  onCancel: () => void;
};

// The bar sits in the middle row and Cancel right under it, so neither
// moves between steps; the note, which comes and goes and can wrap, is last.
const noticeClassName = "grid size-full grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] justify-items-center gap-3";
const titleClassName = "max-w-full self-end truncate text-base font-medium text-foreground";
const cancelClassName = "inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

// One bar runs across all the steps, each an equal share of it.
const toOverall = (fraction: number, step: LoadStep | null) => {
  return step ? (step.number - 1 + fraction) / step.total : fraction;
};

const ProgressNotice: FC<ProgressNoticeProps> = ({
  title,
  step,
  label,
  fraction,
  note,
  onCancel,
}) => (
  <div className={noticeClassName}>
    <p role="status" className={titleClassName}>
      {step && (
        <span className="font-normal tabular-nums opacity-70">
          {step.number}/{step.total}{" "}
        </span>
      )}
      {title}
    </p>
    <ProgressBar label={label} fraction={toOverall(fraction, step)} />
    <div className="flex flex-col items-center gap-3 self-start">
      <button type="button" onClick={onCancel} className={cancelClassName}>
        Cancel
      </button>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  </div>
);

export type { ProgressNoticeProps };
export default ProgressNotice;
