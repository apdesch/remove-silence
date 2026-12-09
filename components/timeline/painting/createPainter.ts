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
  monoFont: string;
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

// Canvas fonts can't read CSS variables: a value with var() is thrown out
// whole, leaving 10px in device pixels, half size on a Retina screen. So
// the theme's mono font is read here as a plain family name.
const readMonoFont = (canvas: HTMLCanvasElement) => {
  const family = getComputedStyle(canvas).getPropertyValue("--font-mono");
  return family.trim() || "monospace";
};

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
  monoFont: readMonoFont(canvas),
});

export type { Painter };
export default createPainter;
