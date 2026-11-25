type Size = Readonly<{ width: number; height: number }>;

// The picture's box inside the canvas, letterboxed like the video's own
// object-contain, so the canvas covers the video exactly.
const fitPicture = (picture: Size, canvas: Size) => {
  const scale = Math.min(
    canvas.width / Math.max(picture.width, 1),
    canvas.height / Math.max(picture.height, 1),
  );
  const width = Math.round(picture.width * scale);
  const height = Math.round(picture.height * scale);
  const x = Math.round((canvas.width - width) / 2);
  const y = Math.round((canvas.height - height) / 2);
  return {
    x,
    y,
    width,
    height,
  };
};

export default fitPicture;
