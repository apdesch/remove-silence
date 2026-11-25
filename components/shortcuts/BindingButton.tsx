import type { FC, ReactNode } from "react";

type BindingButtonProps = {
  label: string;
  isRecording: boolean;
  onRecord: () => void;
  onCancel: () => void;
  children: ReactNode;
};

const buttonClassName = "inline-flex min-h-8 items-center gap-1 rounded-md border border-transparent px-1.5 text-sm text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:min-h-11";
const recordingClassName = "inline-flex min-h-8 items-center rounded-md border border-dashed border-ring bg-muted px-2 text-sm text-foreground pointer-coarse:min-h-11";

// One of an action's keys in the editor: click (or Enter) to record new
// ones; clicking elsewhere cancels.
const BindingButton: FC<BindingButtonProps> = ({
  label,
  isRecording,
  onRecord,
  onCancel,
  children,
}) => {
  if (isRecording) {
    return (
      <button
        type="button"
        aria-label={label}
        autoFocus
        onBlur={onCancel}
        className={recordingClassName}
      >
        Press keys…
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onRecord}
      className={buttonClassName}
    >
      {children}
    </button>
  );
};

export default BindingButton;
