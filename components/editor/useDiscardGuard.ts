import { useState } from "react";

type PendingDiscard = { kind: "close" } | { kind: "open"; file: File } | null;
type DiscardGuard = {
  fileName: string;
  hasEdits: boolean;
  onOpenFile: (file: File) => void;
  onCloseFile: () => void;
};
type DiscardDialog = {
  title: string | null;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const describeDiscard = (pending: PendingDiscard, fileName: string) => {
  if (pending?.kind === "open") {
    const title = `Open another file instead of ${fileName}?`;
    return { title, confirmLabel: "Open file" };
  }
  return { title: `Close ${fileName}?`, confirmLabel: "Close file" };
};

type SetPending = (pending: PendingDiscard) => void;

const createDialog = (
  guard: DiscardGuard,
  pending: PendingDiscard,
  setPending: SetPending,
): DiscardDialog => {
  const { title, confirmLabel } = describeDiscard(pending, guard.fileName);
  return {
    title: pending ? title : null,
    confirmLabel,
    onConfirm: () => {
      if (pending?.kind === "close") guard.onCloseFile();
      if (pending?.kind === "open") guard.onOpenFile(pending.file);
      setPending(null);
    },
    onCancel: () => setPending(null),
  };
};

// Closing or replacing the file asks first when there are edits to lose.
const useDiscardGuard = (guard: DiscardGuard) => {
  const { hasEdits, onOpenFile, onCloseFile } = guard;
  const [pending, setPending] = useState<PendingDiscard>(null);
  return {
    requestClose: () => {
      if (!hasEdits) return onCloseFile();
      setPending({ kind: "close" });
    },
    requestOpen: (file: File) => {
      if (!hasEdits) return onOpenFile(file);
      setPending({ kind: "open", file });
    },
    dialog: createDialog(guard, pending, setPending),
  };
};

export default useDiscardGuard;
