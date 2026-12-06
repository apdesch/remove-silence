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

// A touch phone's toolbar has room for one row only if zooming is left to
// pinch, so all three buttons give their place to the editing tools.
const phoneHiddenClassName = "max-sm:pointer-coarse:hidden";

const ZoomControls: FC<ZoomControlsProps> = ({
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onZoomToFit,
}) => (
  <>
    <IconButton
      label="Zoom out"
      onClick={onZoomOut}
      disabled={!canZoomOut}
      className={phoneHiddenClassName}
    >
      <ZoomOut className="size-4" />
    </IconButton>
    <IconButton
      label="Zoom in"
      onClick={onZoomIn}
      disabled={!canZoomIn}
      className={phoneHiddenClassName}
    >
      <ZoomIn className="size-4" />
    </IconButton>
    <IconButton
      label="Zoom to fit"
      onClick={onZoomToFit}
      disabled={!canZoomOut}
      className={phoneHiddenClassName}
    >
      <Maximize2 className="size-4" />
    </IconButton>
  </>
);

export default ZoomControls;
