import { Scissors, Slice, UnfoldHorizontal } from "lucide-react";

import type { FC } from "react";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { RippleState } from "@/lib/timeline/getRippleState";

import IconButton from "@/components/ui/IconButton";

type EditControlsProps = {
  onSplit: () => void;
  ripple: RippleState;
  onRipple: () => void;
  sequenceMode: SequenceMode;
  onSequenceModeChange: (mode: SequenceMode) => void;
};

const EditControls: FC<EditControlsProps> = ({
  onSplit,
  ripple,
  onRipple,
  sequenceMode,
  onSequenceModeChange,
}) => (
  <>
    <IconButton label="Split clip" onClick={onSplit}>
      <Slice className="size-4" />
    </IconButton>
    <IconButton
      label={ripple.label}
      onClick={onRipple}
      disabled={!ripple.canRipple}
    >
      <Scissors className="size-4" />
    </IconButton>
    <IconButton
      label="Leave gaps"
      aria-pressed={sequenceMode === "gaps"}
      onClick={() => {
        onSequenceModeChange(sequenceMode === "gaps" ? "ripple" : "gaps");
      }}
    >
      <UnfoldHorizontal className="size-4" />
    </IconButton>
  </>
);

export default EditControls;
