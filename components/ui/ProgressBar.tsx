import type { FC } from "react";

type ProgressBarProps = { label: string; fraction: number };

const toPercent = (fraction: number) => {
  if (!Number.isFinite(fraction)) return 0;
  return Math.round(Math.min(Math.max(fraction, 0), 1) * 100);
};

const ProgressBar: FC<ProgressBarProps> = ({ label, fraction }) => {
  const percent = toPercent(fraction);
  return (
    <div className="grid w-full max-w-64 gap-1.5">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">
        {percent}%
      </span>
    </div>
  );
};

export default ProgressBar;
