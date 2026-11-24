type HeldPointer = Readonly<{
  clientX: number;
  lastInsideX: number;
  windowWidth: number;
}>;

// Outside the window a held pointer stays at the edge it left by, judged
// from its last position inside: the app's browser pane reports a pointer
// that has left it at a far-off x (huge rather than negative), which
// flipped a leftward drag to the end.
const keepPointerInWindow = (pointer: HeldPointer) => {
  const { clientX, lastInsideX, windowWidth } = pointer;
  const isInside = clientX >= 0 && clientX <= windowWidth;
  if (isInside) return clientX;
  return lastInsideX < windowWidth / 2 ? 0 : windowWidth;
};

export default keepPointerInWindow;
