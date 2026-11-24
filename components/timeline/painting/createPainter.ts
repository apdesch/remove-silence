type PainterColors = Readonly<{
  wave: string;
  silent: string;
  label: string;
  line: string;
}>;
type Painter = Readonly<{
  context: CanvasRenderingContext2D;
  ratio: number;
  width: number;
  height: number;
  colors: PainterColors;
}>;

const readColors = (canvas: HTMLCanvasElement): PainterColors => {
  const style = getComputedStyle(canvas);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    wave: read("--wave"),
    silent: read("--wave-silent"),
    label: read("--muted-foreground"),
    line: read("--border"),
  };
};

// What every painter needs: the context, the pixel ratio the canvas was
// sized at, its size in device pixels and the theme's colours.
const createPainter = (
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  ratio: number,
): Painter => ({
  context,
  ratio,
  width: canvas.width,
  height: canvas.height,
  colors: readColors(canvas),
});

export type { Painter };
export default createPainter;
