import type { FC } from "react";

type InlineAlertProps = {
  message: string;
  confirmLabel: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

const alertClassName = "mt-1 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted px-2 py-1.5 text-sm text-foreground";
const confirmClassName = "rounded-md bg-primary px-2.5 py-1 text-sm text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-2.5";
const cancelClassName = "rounded-md border border-border px-2.5 py-1 text-sm text-foreground hover:bg-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:py-2.5";

// A choice asked in place, under what it's about: a message with a confirm
// button (Replace, Delete…) and Cancel, or Cancel alone when it can only
// be refused.
const InlineAlert: FC<InlineAlertProps> = ({
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}) => (
  <div role="alert" className={alertClassName}>
    <span className="flex-1">{message}</span>
    {confirmLabel && (
      <button type="button" onClick={onConfirm} className={confirmClassName}>
        {confirmLabel}
      </button>
    )}
    <button type="button" onClick={onCancel} className={cancelClassName}>
      Cancel
    </button>
  </div>
);

export default InlineAlert;
