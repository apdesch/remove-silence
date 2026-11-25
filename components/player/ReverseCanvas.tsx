import type { FC, RefObject } from "react";

type ReverseCanvasProps = { canvasRef: RefObject<HTMLCanvasElement | null> };

// Covers the video while WebCodecs pictures play backwards; the reverse
// hooks show and hide it, so it never re-renders per frame.
const ReverseCanvas: FC<ReverseCanvasProps> = ({ canvasRef }) => (
  <canvas
    ref={canvasRef}
    hidden
    aria-hidden
    data-testid="reverse-canvas"
    className="pointer-events-none absolute inset-0 size-full"
  />
);

export default ReverseCanvas;
