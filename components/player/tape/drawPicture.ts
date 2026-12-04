import type { RefObject } from "react";

import measureStage from "./measureStage";

type CanvasRef = RefObject<HTMLCanvasElement | null>;

// Sized to the stage it covers: the canvas is hidden until its first
// picture, so its own box can't be measured.
const fitToStage = (canvasRef: CanvasRef) => {
  const canvas = canvasRef.current;
  const stage = canvas?.parentElement;
  if (!canvas || !stage) return null;
  const { width, height } = measureStage(stage);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas.getContext("2d");
};

// Pictures are decoded at the size the stage shows them, so drawing only
// centers them.
const drawPicture = (canvasRef: CanvasRef, picture: ImageBitmap) => {
  const context = fitToStage(canvasRef);
  if (!context) return;
  const { width, height } = context.canvas;
  context.clearRect(0, 0, width, height);
  const x = Math.round((width - picture.width) / 2);
  const y = Math.round((height - picture.height) / 2);
  context.drawImage(picture, x, y);
};

export default drawPicture;
