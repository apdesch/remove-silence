import type { FC } from "react";
import { Scissors } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import type { SequenceMode } from "@/lib/timeline/buildSequence";
import type { RippleState } from "@/lib/timeline/getRippleState";

type EditControlsProps = {
  ripple: RippleState;
  onRipple: () => void;
  sequenceMode: SequenceMode;
  onSequenceModeChange: (mode: SequenceMode) => void;
};

const leaveGapsClassName = "flex h-8 items-center gap-2 px-2 text-sm whitespace-nowrap text-muted-foreground pointer-coarse:h-11";

// Ripple delete and whether a cut closes the gaps or leaves them.
const EditControls: FC<EditControlsProps> = ({
  ripple,
  onRipple,
  sequenceMode,
  onSequenceModeChange,
}) => (
  <>
    <IconButton
      label={ripple.label}
      onClick={onRipple}
      disabled={!ripple.canRipple}
    >
      <Scissors className="size-4" />
    </IconButton>
    <label className={leaveGapsClassName}>
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={sequenceMode === "gaps"}
        onChange={(event) => {
          onSequenceModeChange(event.target.checked ? "gaps" : "ripple");
        }}
      />
      Leave gaps
    </label>
  </>
);

export default EditControls;
