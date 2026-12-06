import { Trash2 } from "lucide-react";

import type { FC } from "react";
import type { SelectionSummary } from "./describeSelection";

import IconButton from "@/components/ui/IconButton";

type DeleteButtonProps = {
  summary: SelectionSummary | null;
  onDelete: () => void;
};

// Always in its place, disabled with nothing selected, so selecting and
// clearing never move the tools after it.
const DeleteButton: FC<DeleteButtonProps> = ({ summary, onDelete }) => (
  <IconButton
    label={summary?.deleteLabel ?? "Delete"}
    disabled={!summary?.canDelete}
    onClick={onDelete}
  >
    <Trash2 className="size-4" />
  </IconButton>
);

export default DeleteButton;
