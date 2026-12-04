import { PanelRight } from "lucide-react";

import type { FC } from "react";

import IconButton from "@/components/ui/IconButton";

type DetectionToggleProps = { isOpen: boolean; onToggle: () => void };

const DetectionToggle: FC<DetectionToggleProps> = ({ isOpen, onToggle }) => (
  <IconButton
    label={isOpen ? "Hide detection settings" : "Show detection settings"}
    aria-expanded={isOpen}
    aria-controls="detection-section"
    onClick={onToggle}
  >
    <PanelRight className="size-4" />
  </IconButton>
);

export default DetectionToggle;
