import type { FC, ReactNode } from "react";

import ProgressBar from "./ProgressBar";

type ProgressNoticeProps = {
  title: ReactNode;
  label: string;
  fraction: number;
  note: ReactNode;
  onCancel: () => void;
};

// The upload and the playback copy show this same notice. The bar sits in
// the middle row of the panel, so a note that wraps to more lines (a long
// codec name, a phone) grows below it and the bar never moves when one step
// hands over to the next.
const noticeClassName = "grid size-full grid-rows-[minmax(0,1fr)_auto_minmax(0,1fr)] justify-items-center gap-3";
const titleClassName = "max-w-full self-end truncate text-base font-medium text-foreground";
const cancelClassName = "inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

const ProgressNotice: FC<ProgressNoticeProps> = ({
  title,
  label,
  fraction,
  note,
  onCancel,
}) => (
  <div className={noticeClassName}>
    <p className={titleClassName}>{title}</p>
    <ProgressBar label={label} fraction={fraction} />
    <div className="flex flex-col items-center gap-3 self-start">
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <button type="button" onClick={onCancel} className={cancelClassName}>
        Cancel
      </button>
    </div>
  </div>
);

export default ProgressNotice;
