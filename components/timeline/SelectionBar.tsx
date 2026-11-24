import type { FC } from "react";
import { Check, Trash2, Undo2 } from "lucide-react";

type SelectionBarProps = {
  name: string;
  range: string;
  keepState: "remove" | "keep" | null;
  onToggleKeep: () => void;
  onDelete: () => void;
  deleteLabel: string;
  deleteBlockedReason: string | null;
};

const actionClassName = "inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 pointer-coarse:h-11";

// The middle of the timeline bar: what's selected and what can be done to
// it. Empty when nothing is selected.
const SelectionBar: FC<SelectionBarProps> = ({
  name,
  range,
  keepState,
  onToggleKeep,
  onDelete,
  deleteLabel,
  deleteBlockedReason,
}) => (
  <div className="flex min-w-0 flex-wrap items-center gap-2">
    <span className="text-sm text-foreground">{name}</span>
    <span className="font-mono text-xs text-muted-foreground tabular-nums max-sm:hidden">
      {range}
    </span>
    {keepState === "remove" && (
      <button type="button" onClick={onToggleKeep} className={actionClassName}>
        <Check className="size-4" aria-hidden />
        Keep
      </button>
    )}
    {keepState === "keep" && (
      <button type="button" onClick={onToggleKeep} className={actionClassName}>
        <Undo2 className="size-4" aria-hidden />
        Remove
      </button>
    )}
    <button
      type="button"
      onClick={onDelete}
      disabled={deleteBlockedReason !== null}
      aria-describedby={deleteBlockedReason ? "delete-blocked" : undefined}
      className={actionClassName}
    >
      <Trash2 className="size-4" aria-hidden />
      {deleteLabel}
    </button>
    {deleteBlockedReason && (
      <span id="delete-blocked" className="text-xs text-muted-foreground">
        {deleteBlockedReason}
      </span>
    )}
  </div>
);

export default SelectionBar;
