// The jump over a silence is checked once per animation frame. WebKit on a
// busy Linux runner can deliver a frame 150 ms late, so a sample may land
// that far into the silence before the jump; Chromium's frames don't slip.
const jumpSlack = (browserName: string) => {
  return browserName === "webkit" ? 0.3 : 0.1;
};

export default jumpSlack;
