import { AudioLines } from "lucide-react";

import type { FC } from "react";

import IconButton from "@/components/ui/IconButton";

type MeterToggleProps = { isOpen: boolean; onToggle: () => void };

// Phones only: opens the volume meter's drawer over the picture.
const MeterToggle: FC<MeterToggleProps> = ({ isOpen, onToggle }) => (
  <IconButton
    label={isOpen ? "Hide volume meter" : "Show volume meter"}
    aria-pressed={isOpen}
    onClick={onToggle}
  >
    <AudioLines className="size-4" />
  </IconButton>
);

export default MeterToggle;
