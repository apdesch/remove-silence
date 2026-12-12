import { Scissors, Slice } from "lucide-react";

import type { FC } from "react";
import type { RippleState } from "@/lib/timeline/getRippleState";

import IconButton from "@/components/ui/IconButton";

type EditControlsProps = {
  onSplit: () => void;
  ripple: RippleState;
  onRipple: () => void;
};

const EditControls: FC<EditControlsProps> = ({ onSplit, ripple, onRipple }) => (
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
  </>
);

export default EditControls;
