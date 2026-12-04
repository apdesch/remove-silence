import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";

import type { FC } from "react";

import IconButton from "@/components/ui/IconButton";

type ZoomControlsProps = {
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomToFit: () => void;
};

const ZoomControls: FC<ZoomControlsProps> = ({
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onZoomToFit,
}) => (
  <>
    <IconButton label="Zoom out" onClick={onZoomOut} disabled={!canZoomOut}>
      <ZoomOut className="size-4" />
    </IconButton>
    <IconButton label="Zoom in" onClick={onZoomIn} disabled={!canZoomIn}>
      <ZoomIn className="size-4" />
    </IconButton>
    <IconButton
      label="Zoom to fit"
      onClick={onZoomToFit}
      disabled={!canZoomOut}
    >
      <Maximize2 className="size-4" />
    </IconButton>
  </>
);

export default ZoomControls;
