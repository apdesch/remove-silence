import { X } from "lucide-react";

import type { FC } from "react";
import type { ExportState } from "./useMediaExport";

import ButtonTooltip from "@/components/ui/ButtonTooltip";

type ExportProgressProps = {
  state: ExportState;
  onCancel: () => void;
  onRetry: () => void;
  onDismiss: () => void;
};

const boxClassName = "flex h-8 items-center gap-2 rounded-md border border-border px-2 text-sm pointer-coarse:h-11";
const buttonClassName = "rounded-sm px-1.5 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

const toPercent = (fraction: number) => {
  if (!Number.isFinite(fraction)) return 0;
  return Math.floor(Math.min(Math.max(fraction, 0), 1) * 100);
};

// Where the Export button was, while an export runs or after it fails.
const ExportProgress: FC<ExportProgressProps> = ({
  state,
  onCancel,
  onRetry,
  onDismiss,
}) => {
  if (state.status === "failed") {
    return (
      <div role="alert" className={boxClassName}>
        <span className="max-sm:sr-only">The export couldn’t be made.</span>
        <button type="button" className={buttonClassName} onClick={onRetry}>
          Try again
        </button>
        <ButtonTooltip label="Dismiss">
          <button
            type="button"
            aria-label="Dismiss"
            className={buttonClassName}
            onClick={onDismiss}
          >
            <X className="size-4" aria-hidden />
          </button>
        </ButtonTooltip>
      </div>
    );
  }
  if (state.status !== "running") return null;
  return (
    <div role="status" className={boxClassName}>
      <span className="tabular-nums">
        <span className="max-sm:sr-only">Exporting {state.label}… </span>
        {toPercent(state.progress)}%
      </span>
      <button type="button" className={buttonClassName} onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
};

export default ExportProgress;
