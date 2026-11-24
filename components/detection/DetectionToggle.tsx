import type { FC } from "react";
import { PanelRight } from "lucide-react";
import IconButton from "@/components/ui/IconButton";

type DetectionToggleProps = { isOpen: boolean; onToggle: () => void };

// Same button and place at every screen size: it collapses the Detection
// column on large screens and opens it as a drawer below them.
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
